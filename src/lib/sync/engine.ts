/**
 * One signed-in person's sync state: the outbox, and when we last heard back
 * from the server. React wiring lives in `sync-provider.tsx`; this stays plain
 * so it can be tested with a fake Supabase client.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  applyOps,
  isEmptyOps,
  loadOutbox,
  outboxSize,
  overlayOutbox,
  removeSent,
  saveOutbox,
  toOps,
  type Ops,
  type Outbox,
} from "./outbox";
import { keepDeviceTheme, ORIGINAL_THEMES } from "../themes";
import type { ThemePref } from "../types";
import { fetchRemote, pushOps, type Rejection, type RemoteSnapshot, type Synced } from "./remote";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export class SyncEngine {
  private outbox: Outbox;
  private listeners = new Set<() => void>();
  private inflight: Promise<unknown> | null = null;
  /** When a push last landed; a pull that started before then is out of date. */
  lastPushAt = 0;

  constructor(
    private readonly client: SupabaseClient,
    readonly userId: string,
    private readonly storage: StorageLike,
  ) {
    this.outbox = loadOutbox(storage, userId);
  }

  get pending() {
    return outboxSize(this.outbox);
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private changed() {
    saveOutbox(this.storage, this.userId, this.outbox);
    this.listeners.forEach((fn) => fn());
  }

  record(ops: Ops) {
    if (isEmptyOps(ops)) return;
    this.outbox = applyOps(this.outbox, ops);
    this.changed();
  }

  /** Send everything queued. Throws a SyncError when the server can't be reached. */
  async push(): Promise<{ sent: number; reasons: Rejection[] }> {
    // One push at a time; a second caller waits and then sends whatever is left.
    while (this.inflight) await this.inflight.catch(() => undefined);
    if (this.pending === 0) return { sent: 0, reasons: [] };
    const run = (async () => {
      const ops = toOps(this.outbox);
      const res = await pushOps(this.client, this.userId, ops);
      this.outbox = removeSent(removeSent(this.outbox, res.sent), res.rejected);
      const theme = res.sent.profile?.theme;
      if (res.themeFallback) this.storage.setItem(this.themesKey, "1");
      else if (typeof theme === "string" && !ORIGINAL_THEMES.has(theme)) this.storage.removeItem(this.themesKey);
      const sent = res.sent.upserts.length + res.sent.deletes.length + (res.sent.profile ? 1 : 0);
      if (sent > 0) this.lastPushAt = Date.now();
      this.changed();
      if (res.transient) throw res.transient;
      return { sent, reasons: res.reasons };
    })();
    this.inflight = run;
    try {
      return await run;
    } finally {
      this.inflight = null;
    }
  }

  async pull(empty: Synced): Promise<RemoteSnapshot> {
    return fetchRemote(this.client, this.userId, empty);
  }

  private get themesKey() {
    return `roomtone:original-themes-only:${this.userId}`;
  }

  /**
   * Server data with this device's unsent changes laid on top. While the
   * database only knows the original themes it holds the closest one, so a
   * device that picked a newer theme keeps it.
   */
  merge(snapshot: RemoteSnapshot, deviceTheme?: ThemePref): Synced {
    const state = overlayOutbox(snapshot.state, this.outbox);
    if (!deviceTheme || this.storage.getItem(this.themesKey) !== "1") return state;
    const theme = keepDeviceTheme(deviceTheme, state.settings.theme);
    return theme === state.settings.theme ? state : { ...state, settings: { ...state.settings, theme } };
  }

  /** True when this device has finished first-run setup but the server hasn't heard yet. */
  hasPendingOnboarding() {
    return Boolean(this.outbox.profile?.onboarded_at);
  }

  isStale(snapshot: RemoteSnapshot) {
    return this.lastPushAt > snapshot.startedAt;
  }

  /** Forget this device's queue (on sign-out). */
  discard() {
    this.outbox = loadOutbox({ getItem: () => null }, this.userId);
    this.changed();
  }
}
