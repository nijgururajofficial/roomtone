/**
 * Supabase settings. Both values are public by design: the publishable key only
 * grants what row level security allows. Without them Roomtone runs in demo
 * mode and keeps everything on this device.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

/** Set when someone chooses to look around the demo instead of signing in. */
export const DEMO_COOKIE = "rt-demo";

/** Only same-site paths are allowed as a post-sign-in destination. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next.startsWith("/sign-in") || next.startsWith("/auth/")) return "/";
  return next;
}
