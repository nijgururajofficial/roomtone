"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEMO_COOKIE, SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "./env";

let client: SupabaseClient | null = null;

/** The browser client, or null when Supabase isn't configured (demo-only build). */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured || typeof window === "undefined") return null;
  // TanStack Query owns retries (with backoff and offline pausing), so the
  // client's own retries are turned off rather than stacked on top.
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_KEY, { db: { retry: false } });
  return client;
}

export type SignInMethods = { google: boolean; email: boolean };

/** Which sign-in methods the project has switched on. Public settings: no session needed. */
export async function fetchSignInMethods(): Promise<SignInMethods> {
  const res = await fetch(`${SUPABASE_URL.replace(/\/+$/, "")}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } });
  if (!res.ok) throw new Error(`Couldn't read sign-in settings (${res.status})`);
  const { external } = (await res.json()) as { external?: Record<string, unknown> };
  const methods = { google: external?.google === true, email: external?.email === true };
  if (process.env.NODE_ENV === "development" && !methods.google) {
    console.info("[roomtone] Google sign-in is off for this Supabase project (Authentication → Sign In / Providers).");
  }
  return methods;
}

export function enterDemo() {
  document.cookie = `${DEMO_COOKIE}=1; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

export function leaveDemo() {
  document.cookie = `${DEMO_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/**
 * A full page load rather than a client-side route change: the proxy sees the
 * new cookies, and nothing from the previous account stays in memory.
 */
export function reloadTo(path: string) {
  window.location.assign(path);
}
