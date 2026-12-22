"use client";

import type { User } from "@supabase/supabase-js";
import { accountCacheKey, accountReadyKey, DEMO_KEY, useAccount, type AccountUser } from "./account";
import { HAS_PASSWORD } from "./password";
import { emptyData } from "./seed";
import { useRoomtone } from "./store";
import { getSupabase } from "./supabase/client";

function toAccountUser(user: User): AccountUser {
  const meta = user.user_metadata ?? {};
  const pick = (...keys: string[]) => keys.map((k) => meta[k]).find((v): v is string => typeof v === "string" && !!v) ?? null;
  return {
    id: user.id,
    email: user.email ?? null,
    name: pick("full_name", "name")?.split(" ")[0] ?? null,
    avatarUrl: pick("avatar_url", "picture"),
    hasPassword: meta[HAS_PASSWORD] === true,
  };
}

/**
 * Decide whose data this tab shows, then load it from this device.
 * Signed in: that account's cached copy (the server copy follows).
 * Otherwise: the demo, kept in this browser only.
 */
export async function startSession() {
  const supabase = getSupabase();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;

  if (!session) {
    useRoomtone.persist.setOptions({ name: DEMO_KEY });
    await useRoomtone.persist.rehydrate();
    useAccount.setState({ mode: "demo", user: null, phase: "ready" });
    return;
  }

  const user = toAccountUser(session.user);
  const key = accountCacheKey(user.id);
  const cached = localStorage.getItem(key) !== null && localStorage.getItem(accountReadyKey(user.id)) === "1";
  useRoomtone.persist.setOptions({ name: key });
  await useRoomtone.persist.rehydrate();
  // Never show the demo under someone's account while their data loads.
  if (!cached) useRoomtone.getState().replaceData(emptyData());
  useAccount.setState({ mode: "account", user, phase: cached ? "ready" : "loading" });
}
