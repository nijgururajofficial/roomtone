"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { accountCacheKey, accountReadyKey, DEMO_KEY, useAccount, type AccountUser, type OnboardingChoice, type SyncStatus } from "@/lib/account";
import { buildSeed, emptyData } from "@/lib/seed";
import { useRoomtone } from "@/lib/store";
import { getSupabase, reloadTo } from "@/lib/supabase/client";
import { SyncEngine } from "@/lib/sync/engine";
import { diffState, fullStateOps, isEmptyOps } from "@/lib/sync/outbox";
import { isSetupError, isTransient, type Synced } from "@/lib/sync/remote";
import { chooseFromLibrary } from "@/lib/trackers/library";
import { profilePatch } from "@/lib/sync/tables";
import { PersistedSchema, type PersistedState } from "@/lib/types";

/** The demo data saved on this device, if any. */
export function readDeviceData(): PersistedState | null {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (!raw) return null;
    const parsed = PersistedSchema.safeParse((JSON.parse(raw) as { state?: unknown }).state);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Keeps a signed-in person's data in step with Supabase.
 *
 * The store stays the source of truth on screen, so logging a session, the XP
 * toast, harmony and the meadow all react instantly. Every change is recorded
 * in an outbox and pushed by a TanStack Query mutation that retries with
 * backoff and pauses while offline. The server copy is pulled with useQuery
 * on load and when the window regains focus.
 */
export function SyncProvider({ user }: { user: AccountUser }) {
  const [engine] = useState(() => new SyncEngine(getSupabase()!, user.id, window.localStorage));
  const queryClient = useQueryClient();
  const applying = useRef(false);
  const signingOut = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Replace the store's data without echoing it back to the server. */
  const apply = useCallback((data: Synced) => {
    applying.current = true;
    try {
      useRoomtone.getState().replaceData(data);
    } finally {
      applying.current = false;
    }
  }, []);

  /* ---------------- push ---------------- */

  const push = useMutation({
    mutationKey: ["push", user.id],
    mutationFn: () => engine.push(),
    scope: { id: `push:${user.id}` },
    networkMode: "online",
    retry: (count, error) => isTransient(error) && count < 4,
    retryDelay: (attempt) => Math.min(30_000, 1500 * 2 ** attempt),
    onSuccess: (res) => {
      useAccount.setState((s) => ({ sync: { ...s.sync, lastSyncedAt: Date.now() } }));
      if (res.reasons.length) {
        console.error("[roomtone sync] the server refused some changes", res.reasons);
        useRoomtone.getState().pushToast({
          title: res.reasons.length === 1 ? "One change didn't save" : `${res.reasons.length} changes didn't save`,
          detail: "Your account refused them; everything else synced.",
        });
      }
    },
  });
  const { mutate } = push;

  const schedule = useCallback(
    (delay = 700) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => mutate(), delay);
    },
    [mutate],
  );

  // Record every change to synced data.
  useEffect(
    () =>
      useRoomtone.subscribe((state, prev) => {
        if (applying.current || signingOut.current) return;
        const ops = diffState(prev, state);
        if (isEmptyOps(ops)) return;
        engine.record(ops);
        schedule();
      }),
    [engine, schedule],
  );

  // Send leftovers from a previous visit, retry after coming back online,
  // and try to send before the tab is hidden or closed.
  useEffect(() => {
    if (engine.pending) schedule(0);
    const online = () => engine.pending && schedule(0);
    const hidden = () => document.visibilityState === "hidden" && engine.pending && schedule(0);
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [engine, schedule]);

  // After retries run out, try again in a minute.
  useEffect(() => {
    if (!push.isError) return;
    const id = setTimeout(() => engine.pending && mutate(), 60_000);
    return () => clearTimeout(id);
  }, [push.isError, engine, mutate]);

  /* ---------------- status ---------------- */

  const pending = useSyncExternalStore(
    (cb) => engine.subscribe(cb),
    () => engine.pending,
    () => 0,
  );
  useEffect(() => {
    // TanStack pauses retries while offline and while the tab is in the background.
    const status: SyncStatus = push.isPaused
      ? navigator.onLine
        ? "retrying"
        : "offline"
      : push.isPending
        ? "saving"
        : pending > 0 && push.isError
          ? "retrying"
          : pending > 0
            ? "saving"
            : "synced";
    useAccount.setState((s) => ({ sync: { ...s.sync, status, pending } }));
  }, [pending, push.isPaused, push.isPending, push.isError]);

  /* ---------------- pull ---------------- */

  const remote = useQuery({
    queryKey: ["remote", user.id],
    queryFn: async () => {
      // Send what we have first, so the copy we read back includes it.
      await engine.push().catch(() => undefined);
      return engine.pull(emptyData());
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: (count, error) => isTransient(error) && count < 2,
  });

  useEffect(() => {
    const snap = remote.data;
    if (!snap) return;
    if (engine.isStale(snap)) {
      void queryClient.invalidateQueries({ queryKey: ["remote", user.id] });
      return;
    }
    if (!snap.onboarded && !engine.hasPendingOnboarding()) {
      useAccount.setState({ phase: "onboarding", displayName: snap.displayName ?? user.name });
      return;
    }
    apply(engine.merge(snap, useRoomtone.getState().settings.theme));
    localStorage.setItem(accountReadyKey(user.id), "1");
    useAccount.setState((s) => ({ phase: "ready", loadError: null, sync: { ...s.sync, needsMigration: snap.missing.length > 0 } }));
  }, [remote.data, engine, apply, queryClient, user.id, user.name]);

  useEffect(() => {
    if (!remote.error) return;
    if (useAccount.getState().phase === "loading") {
      useAccount.setState({
        loadError: isSetupError(remote.error)
          ? "This Supabase project doesn't have Roomtone's tables yet. Run the migration in supabase/migrations, then try again."
          : "Couldn't reach your account. Check your connection and try again.",
      });
    }
  }, [remote.error]);

  /* ---------------- actions ---------------- */

  const finishOnboarding = useCallback(
    (choice: OnboardingChoice, trackers?: string[]) => {
      const device = readDeviceData();
      const base = choice === "device" ? (device ?? buildSeed()) : emptyData();
      const name = useAccount.getState().displayName ?? user.name ?? base.settings.name;
      const data: Synced = {
        ...base,
        settings: { ...base.settings, name: name.slice(0, 40), theme: device?.settings.theme ?? base.settings.theme },
        trackers: trackers?.length ? chooseFromLibrary(base.trackers, trackers) : base.trackers,
      };
      apply(data);
      engine.record(fullStateOps(data, emptyData()));
      engine.record({
        upserts: [],
        deletes: [],
        profile: { ...profilePatch(data.settings), onboarded_at: new Date().toISOString() },
      });
      localStorage.setItem(accountReadyKey(user.id), "1");
      useAccount.setState({ phase: "ready" });
      mutate();
    },
    [apply, engine, mutate, user.id, user.name],
  );

  const signOut = useCallback(
    async (force = false) => {
      clearTimeout(timer.current);
      try {
        await Promise.race([engine.push(), sleep(5000)]);
      } catch {
        // Offline: handled below.
      }
      if (!force && engine.pending > 0) return { unsynced: engine.pending };
      signingOut.current = true;
      await getSupabase()
        ?.auth.signOut({ scope: "local" })
        .catch(() => undefined);
      // Leave nothing of this account behind on a shared device.
      engine.discard();
      localStorage.removeItem(accountCacheKey(user.id));
      localStorage.removeItem(accountReadyKey(user.id));
      queryClient.clear();
      reloadTo("/sign-in");
    },
    [engine, queryClient, user.id],
  );

  useEffect(() => {
    useAccount.setState({
      actions: {
        syncNow: () => schedule(0),
        retryLoad: () => void remote.refetch(),
        finishOnboarding,
        signOut,
      },
    });
  }, [schedule, remote.refetch, finishOnboarding, signOut]); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow sign-outs and account switches made in another tab.
  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (signingOut.current) return;
      if (event === "SIGNED_OUT") reloadTo("/sign-in");
      else if (session && session.user.id !== user.id) reloadTo("/");
    });
    return () => data.subscription.unsubscribe();
  }, [user.id]);

  return null;
}
