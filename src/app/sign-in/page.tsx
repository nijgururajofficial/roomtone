"use client";

import { ArrowRight, Mail } from "lucide-react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { z } from "zod";
import { GoogleMark } from "@/components/account/google-mark";
import { MeadowBackdrop } from "@/components/account/meadow-backdrop";
import { LogoMark } from "@/components/shell/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { enterDemo, fetchSignInMethods, getSupabase, reloadTo } from "@/lib/supabase/client";
import { safeNext, supabaseConfigured } from "@/lib/supabase/env";

const ERRORS: Record<string, string> = {
  link: "That sign-in link has expired or was already used. Ask for a new one below.",
  "other-browser":
    "That link was opened in a different browser from the one that asked for it. Open it there, or ask for a new link here.",
  cancelled: "Google sign-in was cancelled. You can try again whenever you're ready.",
  provider: "Google couldn't sign you in just now. Try again, or use your email instead.",
  "google-off": "Google sign-in isn't switched on for this copy of Roomtone yet. Use your email instead.",
  "not-configured": "Accounts aren't set up on this copy of Roomtone yet.",
};

const Email = z.email("Enter an email address, like you@example.com.");

const METHODS = { queryKey: ["sign-in-methods"], queryFn: fetchSignInMethods, staleTime: Infinity, retry: 1 } as const;

function SignInCard() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [error, setError] = useState<string | null>(() => ERRORS[params.get("error") ?? ""] ?? null);

  // Only offer what the project has switched on. Until we know (or if the check
  // fails) both are shown, so nobody is locked out by a slow request.
  const queryClient = useQueryClient();
  const methods = useQuery({ ...METHODS, enabled: supabaseConfigured });
  const showGoogle = methods.data?.google !== false;
  const showEmail = methods.data?.email !== false;

  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const google = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy("google");
    setError(null);
    // Never send someone to a provider the project hasn't enabled: Supabase answers with a bare JSON error page.
    const enabled = await queryClient
      .ensureQueryData(METHODS)
      .then((m) => m.google)
      .catch(() => true);
    if (!enabled) {
      setBusy(null);
      setError(ERRORS["google-off"]);
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    if (error) {
      setBusy(null);
      setError(ERRORS.provider);
    }
  };

  const emailLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabase();
    const parsed = Email.safeParse(email.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    if (!supabase) return;
    setBusy("email");
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email: parsed.data, options: { emailRedirectTo: callback() } });
    setBusy(null);
    if (error) {
      setError(
        error.status === 429
          ? "Too many links in a short while. Wait a minute, then try again."
          : !error.status
            ? "Couldn't reach the sign-in service. Check your connection and try again."
            : error.code === "email_address_not_authorized"
              ? "This copy of Roomtone can only email its own team for now. Use Google, or ask whoever runs it to set up email."
              : "We couldn't send a link to that address. Check it and try again.",
      );
      return;
    }
    setSentTo(parsed.data);
  };

  const demo = () => {
    enterDemo();
    reloadTo(next);
  };

  return (
    <main className="relative z-10 grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[25rem] rounded-[32px] bg-card-strong p-7 shadow-lift backdrop-blur-xl sm:p-9">
        <div className="flex items-center gap-2.5">
          <LogoMark size={40} />
          <span className="display text-[1.5rem] leading-none">Roomtone</span>
        </div>

        {!supabaseConfigured ? (
          <>
            <h1 className="display mt-7 text-[2rem] leading-tight">Accounts aren&apos;t set up yet</h1>
            <p className="mt-3 text-ink-soft">
              This copy has no Supabase keys, so everything stays in this browser. The README explains how to connect an
              account.
            </p>
            <Button asChild variant="solid" className="mt-7 w-full">
              <Link href="/">
                Open Roomtone <ArrowRight size={16} aria-hidden />
              </Link>
            </Button>
          </>
        ) : sentTo ? (
          <>
            <h1 className="display mt-7 text-[2rem] leading-tight">Check your inbox</h1>
            <p className="mt-3 text-ink-soft">
              We sent a sign-in link to <span className="font-semibold text-ink">{sentTo}</span>. Open it in this
              browser and you&apos;ll land back in your meadow.
            </p>
            <Button variant="ghost" className="mt-6 -ml-3" onClick={() => setSentTo(null)}>
              Use a different email
            </Button>
          </>
        ) : (
          <>
            <h1 className="display mt-7 text-[2rem] leading-tight">Your meadow, on every device</h1>
            <p className="mt-3 text-ink-soft">Sign in to keep your practice, pages and evenings in one calm place.</p>

            {error && (
              <p role="alert" className="mt-5 rounded-2xl bg-[var(--life-tint)] px-4 py-3 text-sm text-[var(--life-ink)]">
                {error}
              </p>
            )}

            {showGoogle && (
              <Button variant="solid" className="mt-6 h-12 w-full" onClick={google} disabled={busy !== null}>
                <GoogleMark /> {busy === "google" ? "Opening Google…" : "Continue with Google"}
              </Button>
            )}

            {showGoogle && showEmail && (
              <div className="my-6 flex items-center gap-3 text-xs text-ink-faint" aria-hidden>
                <span className="h-px flex-1 bg-[var(--line)]" /> or use your email <span className="h-px flex-1 bg-[var(--line)]" />
              </div>
            )}

            {!showGoogle && !showEmail && (
              <p className="mt-6 text-sm text-ink-soft">
                Sign-in isn&apos;t switched on for this copy of Roomtone yet. You can still look around the demo.
              </p>
            )}

            {showEmail && (
              <form
                onSubmit={emailLink}
                className={showGoogle ? "flex flex-col gap-2.5" : "mt-6 flex flex-col gap-2.5"}
                noValidate
              >
                <label htmlFor="email" className="sr-only">
                  Email address
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Button
                  type="submit"
                  variant={showGoogle ? "soft" : "solid"}
                  className={showGoogle ? "h-11 w-full" : "h-12 w-full"}
                  disabled={busy !== null}
                >
                  <Mail size={16} aria-hidden /> {busy === "email" ? "Sending…" : "Email me a sign-in link"}
                </Button>
              </form>
            )}

            <div className="mt-7 border-t border-[var(--line)] pt-5 text-center">
              <button
                type="button"
                onClick={demo}
                className="cursor-pointer text-sm font-semibold text-ink-soft underline decoration-[var(--line)] underline-offset-4 hover:text-ink"
              >
                Look around the demo first
              </button>
              <p className="mt-1 text-xs text-ink-faint">
                The demo stays in this browser and isn&apos;t saved to an account.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function SignInPage() {
  return (
    <>
      <MeadowBackdrop />
      <Suspense>
        <SignInCard />
      </Suspense>
    </>
  );
}
