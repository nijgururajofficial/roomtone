import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, safeNext, supabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Where Google and email sign-in links land. Exchanges the one-time code for a
 * session cookie, then sends the person on to where they were headed.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const fail = (reason: string) => NextResponse.redirect(new URL(`/sign-in?error=${reason}`, url.origin));

  if (!supabaseConfigured) return fail("not-configured");
  if (url.searchParams.get("error")) {
    return fail(url.searchParams.get("error") === "access_denied" ? "cancelled" : "provider");
  }

  const supabase = await createSupabaseServer();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // Default email links only work in the browser that asked for them.
    if (error?.code === "pkce_code_verifier_not_found") return fail("other-browser");
    if (error) return fail("link");
  } else if (tokenHash && type) {
    if ((await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error) return fail("link");
  } else {
    return fail("link");
  }

  const res = NextResponse.redirect(new URL(next, url.origin));
  res.cookies.delete(DEMO_COOKIE);
  return res;
}
