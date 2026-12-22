"use client";

import { ArrowRight, KeyRound, Mail } from "lucide-react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { z } from "zod";
import { GoogleMark } from "@/components/account/google-mark";
import { MeadowBackdrop } from "@/components/account/meadow-backdrop";
import { LogoMark } from "@/components/shell/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { HAS_PASSWORD, Password, PASSWORD_MIN, passwordAuthMessage, RESET_LANDING } from "@/lib/password";
import { enterDemo, fetchSignInMethods, getSupabase, leaveDemo, reloadTo } from "@/lib/supabase/client";
import { safeNext, supabaseConfigured } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";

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

type Method = "password" | "link";
type Busy = "google" | "password" | "link" | "reset" | "resend" | null;
/** Follow-ups offered inside an error, so a dead end always has a way out. */
type Way = "link" | "reset" | "resend" | "sign-in";
type Problem = { message: string; hint?: string; ways?: Way[] };
type Sent = { kind: "link" | "reset" | "confirm"; email: string };

// Remember whether this browser last used a password or an email link.
const METHOD_KEY = "roomtone:sign-in-method";
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readMethod = () => localStorage.getItem(METHOD_KEY);

function linkError(error: { code?: string | null; status?: number | null }) {
  if (error.status === 429) return "Too many emails in a short while. Wait a minute, then try again.";
  if (!error.status) return "Couldn't reach the sign-in service. Check your connection and try again.";
  if (error.code === "email_address_not_authorized") {
    return "This copy of Roomtone can only email its own team for now. Ask whoever runs it to set up email.";
  }
  return "We couldn't send an email to that address. Check it and try again.";
}

function MethodSwitch({ value, onChange }: { value: Method; onChange: (m: Method) => void }) {
  const options: { id: Method; label: string }[] = [
    { id: "password", label: "Password" },
    { id: "link", label: "Email link" },
  ];
  const onKeyDown = (e: KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const nextMethod = value === "password" ? "link" : "password";
    onChange(nextMethod);
    document.getElementById(`method-${nextMethod}`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label="How to sign in" className="grid grid-cols-2 gap-1 rounded-2xl bg-well p-1" onKeyDown={onKeyDown}>
      {options.map((o) => (
        <button
          key={o.id}
          id={`method-${o.id}`}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          tabIndex={value === o.id ? 0 : -1}
          onClick={() => onChange(o.id)}
          className={cn(
            "h-9 cursor-pointer rounded-xl text-sm font-semibold transition-colors",
            value === o.id ? "bg-card-strong text-ink shadow-soft" : "text-ink-soft hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SentNote({ sent, onBack }: { sent: Sent; onBack: () => void }) {
  const copy: Record<Sent["kind"], { title: string; body: ReactNode }> = {
    link: {
      title: "Check your inbox",
      body: (
        <>
          We sent a sign-in link to <b className="font-semibold text-ink">{sent.email}</b>. Open it in this browser and
          you&apos;ll land back in your meadow.
        </>
      ),
    },
    reset: {
      title: "Check your inbox",
      body: (
        <>
          If there&apos;s an account for <b className="font-semibold text-ink">{sent.email}</b>, a link to set a password
          is on its way. Open it in this browser and you&apos;ll land in Settings, ready to choose one.
        </>
      ),
    },
    confirm: {
      title: "Confirm your email",
      body: (
        <>
          We sent a link to <b className="font-semibold text-ink">{sent.email}</b>. Open it in this browser to finish
          creating your account.
        </>
      ),
    },
  };
  return (
    <>
      <h1 className="display mt-7 text-[2rem] leading-tight">{copy[sent.kind].title}</h1>
      <p className="mt-3 text-ink-soft">{copy[sent.kind].body}</p>
      <Button variant="ghost" className="-ml-3 mt-6" onClick={onBack}>
        Back to sign in
      </Button>
    </>
  );
}

function SignInCard() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [problem, setProblem] = useState<Problem | null>(() => {
    const message = ERRORS[params.get("error") ?? ""];
    return message ? { message } : null;
  });

  const stored = useSyncExternalStore(subscribe, readMethod, () => null);
  const [picked, setPicked] = useState<Method | null>(null);
  const method: Method = picked ?? (stored === "link" ? "link" : "password");
  const pickMethod = (m: Method) => {
    setPicked(m);
    setProblem(null);
    localStorage.setItem(METHOD_KEY, m);
  };

  // Only offer what the project has switched on. Until we know (or if the check
  // fails) both are shown, so nobody is locked out by a slow request.
  const queryClient = useQueryClient();
  const methods = useQuery({ ...METHODS, enabled: supabaseConfigured });
  const showGoogle = methods.data?.google !== false;
  const showEmail = methods.data?.email !== false;

  const callback = (to = next) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;

  /** The typed email, or null after explaining what's wrong with it. */
  const checkedEmail = () => {
    const parsed = Email.safeParse(email.trim());
    if (parsed.success) return parsed.data;
    setProblem({ message: parsed.error.issues[0].message });
    return null;
  };

  const google = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy("google");
    setProblem(null);
    // Never send someone to a provider the project hasn't enabled: Supabase answers with a bare JSON error page.
    const enabled = await queryClient
      .ensureQueryData(METHODS)
      .then((m) => m.google)
      .catch(() => true);
    if (!enabled) {
      setBusy(null);
      setProblem({ message: ERRORS["google-off"] });
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    if (error) {
      setBusy(null);
      setProblem({ message: ERRORS.provider });
    }
  };

  const sendLink = async () => {
    const supabase = getSupabase();
    const to = checkedEmail();
    if (!supabase || !to) return;
    setBusy("link");
    setProblem(null);
    const { error } = await supabase.auth.signInWithOtp({ email: to, options: { emailRedirectTo: callback() } });
    setBusy(null);
    if (error) return setProblem({ message: linkError(error) });
    setSent({ kind: "link", email: to });
  };

  const sendReset = async () => {
    const supabase = getSupabase();
    const to = checkedEmail();
    if (!supabase || !to) return;
    setBusy("reset");
    setProblem(null);
    const { error } = await supabase.auth.resetPasswordForEmail(to, { redirectTo: callback(RESET_LANDING) });
    setBusy(null);
    if (error) return setProblem({ message: linkError(error) });
    setSent({ kind: "reset", email: to });
  };

  const resendConfirmation = async () => {
    const supabase = getSupabase();
    const to = checkedEmail();
    if (!supabase || !to) return;
    setBusy("resend");
    const { error } = await supabase.auth.resend({ type: "signup", email: to, options: { emailRedirectTo: callback() } });
    setBusy(null);
    if (error) return setProblem({ message: linkError(error) });
    setSent({ kind: "confirm", email: to });
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabase();
    const to = checkedEmail();
    if (!supabase || !to) return;
    if (creating) {
      const parsed = Password.safeParse(password);
      if (!parsed.success) return setProblem({ message: parsed.error.issues[0].message });
    } else if (!password) {
      return setProblem({ message: "Enter your password." });
    }
    setBusy("password");
    setProblem(null);

    if (creating) {
      const { data, error } = await supabase.auth.signUp({
        email: to,
        password,
        options: { emailRedirectTo: callback(), data: { [HAS_PASSWORD]: true } },
      });
      if (error) {
        setBusy(null);
        const exists = error.code === "user_already_exists" || error.code === "email_exists";
        return setProblem({ message: passwordAuthMessage(error), ways: exists ? ["sign-in", "reset"] : undefined });
      }
      // With email confirmation on, an address that already has an account comes back with no identities.
      if (!data.session && data.user?.identities?.length === 0) {
        setBusy(null);
        return setProblem({ message: passwordAuthMessage({ code: "user_already_exists", status: 422 }), ways: ["sign-in", "reset"] });
      }
      if (!data.session) {
        setBusy(null);
        return setSent({ kind: "confirm", email: to });
      }
      return enterAccount();
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email: to, password });
    if (error) {
      setBusy(null);
      if (error.code === "invalid_credentials") {
        return setProblem({
          message: passwordAuthMessage(error),
          hint: "If you've only signed in with email links before, your account doesn't have a password yet.",
          ways: ["link", "reset"],
        });
      }
      if (error.code === "email_not_confirmed") return setProblem({ message: passwordAuthMessage(error), ways: ["resend"] });
      return setProblem({ message: passwordAuthMessage(error) });
    }
    // Accounts that got a password some other way learn they have one.
    if (data.user.user_metadata?.[HAS_PASSWORD] !== true) {
      await supabase.auth.updateUser({ data: { [HAS_PASSWORD]: true } });
    }
    enterAccount();
  };

  /** Like the email-link callback: leave the demo behind, then load the account fresh. */
  const enterAccount = () => {
    leaveDemo();
    reloadTo(next);
  };

  const demo = () => {
    enterDemo();
    reloadTo(next);
  };

  const ways: Record<Way, { label: string; run: () => void }> = {
    link: { label: "Email me a sign-in link", run: () => void sendLink() },
    reset: { label: "Email me a link to set a password", run: () => void sendReset() },
    resend: { label: "Send the confirmation again", run: () => void resendConfirmation() },
    "sign-in": {
      label: "Sign in instead",
      run: () => {
        setCreating(false);
        setProblem(null);
      },
    },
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
        ) : sent ? (
          <SentNote sent={sent} onBack={() => setSent(null)} />
        ) : (
          <>
            <h1 className="display mt-7 text-[2rem] leading-tight">
              {creating && method === "password" ? "Start your meadow" : "Your meadow, on every device"}
            </h1>
            <p className="mt-3 text-ink-soft">
              {creating && method === "password"
                ? "Create an account to keep your practice, pages and evenings in one calm place."
                : "Sign in to keep your practice, pages and evenings in one calm place."}
            </p>

            {problem && (
              <div role="alert" className="mt-5 rounded-2xl bg-[var(--life-tint)] px-4 py-3 text-sm text-[var(--life-ink)]">
                <p>{problem.message}</p>
                {problem.hint && <p className="mt-1.5">{problem.hint}</p>}
                {problem.ways && (
                  <div className="mt-2.5 flex flex-col items-start gap-1">
                    {problem.ways.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={ways[w].run}
                        disabled={busy !== null}
                        className="cursor-pointer font-semibold underline decoration-current/30 underline-offset-4 hover:decoration-current disabled:cursor-default disabled:opacity-60"
                      >
                        {ways[w].label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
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
              <div className={showGoogle ? "" : "mt-6"}>
                <MethodSwitch value={method} onChange={pickMethod} />

                {method === "password" ? (
                  <form onSubmit={submitPassword} className="mt-4 flex flex-col gap-3" noValidate>
                    <div>
                      <label htmlFor="email" className="mb-1.5 block text-[0.82rem] font-semibold text-ink-soft">
                        Email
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
                    </div>
                    <div>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3">
                        <label htmlFor="password" className="text-[0.82rem] font-semibold text-ink-soft">
                          Password
                        </label>
                        {!creating && (
                          <button
                            type="button"
                            onClick={() => void sendReset()}
                            disabled={busy !== null}
                            className="cursor-pointer text-xs font-semibold text-ink-soft underline decoration-[var(--line)] underline-offset-4 hover:text-ink"
                          >
                            {busy === "reset" ? "Sending…" : "Forgot it, or never set one?"}
                          </button>
                        )}
                      </div>
                      <PasswordInput
                        id="password"
                        autoComplete={creating ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        aria-describedby={creating ? "password-hint" : undefined}
                      />
                      {creating && (
                        <p id="password-hint" className="mt-1.5 text-xs text-ink-faint">
                          At least {PASSWORD_MIN} characters. A short phrase is easy to remember.
                        </p>
                      )}
                    </div>
                    <Button type="submit" variant="solid" className="mt-1 h-12 w-full" disabled={busy !== null}>
                      <KeyRound size={16} aria-hidden />{" "}
                      {busy === "password" ? (creating ? "Creating…" : "Signing in…") : creating ? "Create account" : "Sign in"}
                    </Button>
                    <p className="text-center text-sm text-ink-soft">
                      {creating ? "Already have an account? " : "New here? "}
                      <button
                        type="button"
                        onClick={() => {
                          setCreating((c) => !c);
                          setProblem(null);
                        }}
                        className="cursor-pointer font-semibold text-ink underline decoration-[var(--line)] underline-offset-4"
                      >
                        {creating ? "Sign in" : "Create an account"}
                      </button>
                    </p>
                  </form>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendLink();
                    }}
                    className="mt-4 flex flex-col gap-3"
                    noValidate
                  >
                    <div>
                      <label htmlFor="link-email" className="mb-1.5 block text-[0.82rem] font-semibold text-ink-soft">
                        Email
                      </label>
                      <Input
                        id="link-email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <Button type="submit" variant="solid" className="mt-1 h-12 w-full" disabled={busy !== null}>
                      <Mail size={16} aria-hidden /> {busy === "link" ? "Sending…" : "Email me a sign-in link"}
                    </Button>
                    <p className="text-center text-xs text-ink-faint">
                      No password needed. Once you&apos;re in, you can add one in Settings.
                    </p>
                  </form>
                )}
              </div>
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
