"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, KeyRound } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { forwardRef, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PasswordInput } from "@/components/ui/password-input";
import { SectionHead } from "@/components/ui/section";
import { useAccount } from "@/lib/account";
import {
  HAS_PASSWORD,
  NewPassword,
  PASSWORD_MIN,
  passwordAuthMessage,
  RESET_LANDING,
  resetGraceApplies,
} from "@/lib/password";
import { getSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/** Whether this session was just opened from a reset link, so the old password can be skipped. */
async function readResetGrace(cameFromResetLink: boolean) {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { data } = await supabase.auth.getClaims();
  return resetGraceApplies(data?.claims.amr, Date.now(), cameFromResetLink);
}

/**
 * Set or change the account's password. Changing one asks for the current
 * password, unless the session was just opened from a reset link (that's how
 * people who forgot it get back in). `?password=new` arrives from a reset
 * email, `?password=add` from the suggestion on Today: both bring this card
 * into view with the first field focused.
 */
export function PasswordCard() {
  const mode = useAccount((s) => s.mode);
  const user = useAccount((s) => s.user);
  const params = useSearchParams();
  const intent = params.get("password");
  const fromReset = intent === "new";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [current, setCurrent] = useState("");
  /** A reset link is good for one change; after that, or once it times out, ask for the password. */
  const [graceSpent, setGraceSpent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const firstField = useRef<HTMLInputElement>(null);

  const ready = mode === "account" && user !== null;
  const has = user?.hasPassword ?? false;
  const grace = useQuery({
    queryKey: ["password-reset-grace", user?.id, fromReset],
    queryFn: () => readResetGrace(fromReset),
    enabled: ready && has,
    staleTime: 0,
  });
  // Until the session is read, trust a reset-link landing so the field doesn't flash; saving checks for real.
  const inGrace = has && !graceSpent && (grace.data ?? fromReset);
  const askCurrent = has && !inGrace;

  useEffect(() => {
    if (!ready || (intent !== "new" && intent !== "add")) return;
    cardRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    firstField.current?.focus({ preventScroll: true });
  }, [ready, intent]);

  if (!ready) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(null);
    const supabase = getSupabase();
    if (!supabase) return;
    if (askCurrent && !current) return setProblem("Enter your current password.");
    const parsed = NewPassword.safeParse({ password, confirm });
    if (!parsed.success) return setProblem(parsed.error.issues[0].message);
    if (askCurrent && current === password) return setProblem(passwordAuthMessage({ code: "same_password", status: 422 }));
    setBusy(true);
    setProblem(null);

    if (has && !askCurrent && !(await readResetGrace(fromReset))) {
      setBusy(false);
      setGraceSpent(true);
      return setProblem("Your reset link has timed out here. Enter your current password, or use “Forgot it?” for a fresh link.");
    }
    if (askCurrent) {
      // Supabase only checks a current password when the project is set to require
      // one, so check it here by signing in with it. Same account, so nothing reloads.
      const { error } = await supabase.auth.signInWithPassword({ email: user.email ?? "", password: current });
      if (error) {
        setBusy(false);
        return setProblem(
          passwordAuthMessage(error.code === "invalid_credentials" ? { code: "current_password_mismatch", status: 400 } : error),
        );
      }
    }

    const { error } = await supabase.auth.updateUser({
      password,
      data: { [HAS_PASSWORD]: true },
      // Lets Supabase check it too, if the project is ever set to require it.
      ...(askCurrent ? { current_password: current } : {}),
    });
    setBusy(false);
    if (error) {
      if (error.code === "current_password_required" || error.code === "current_password_mismatch") setGraceSpent(true);
      return setProblem(passwordAuthMessage(error));
    }
    useAccount.setState((s) => ({ user: s.user && { ...s.user, hasPassword: true } }));
    setPassword("");
    setConfirm("");
    setCurrent("");
    if (has && !askCurrent) setGraceSpent(true);
    setSaved(
      has
        ? "Password changed. Use the new one next time you sign in."
        : "Password saved. Next time, sign in with your email and this password. Email links still work too.",
    );
    // Drop ?password=… so a refresh doesn't re-focus the form.
    if (intent) window.history.replaceState(null, "", window.location.pathname);
  };

  const sendReset = async () => {
    const supabase = getSupabase();
    if (!supabase || !user.email) return;
    setSendingReset(true);
    setProblem(null);
    setSaved(null);
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(RESET_LANDING)}`,
    });
    setSendingReset(false);
    if (error) return setProblem(passwordAuthMessage(error));
    setSaved(`We sent a reset link to ${user.email}. Open it in this browser to choose a new password without the old one.`);
  };

  const title = (has ? inGrace : fromReset) ? "Choose a new password" : "Password";
  const lead = !has
    ? fromReset
      ? "You're signed in from your email link. Pick a password to use from now on."
      : "You sign in with email links right now. Add a password to sign in straight away, without waiting for an email."
    : inGrace
      ? "You opened a reset link, so you don't need your old password. Pick a new one to use from now on."
      : "Change the password you sign in with. You'll need your current one first.";

  return (
    <div ref={cardRef}>
      <Card as="section" aria-labelledby="password-title" className={cn("p-6 sm:p-7", (intent === "new" || intent === "add") && "ring-2 ring-lavender")}>
        <SectionHead id="password-title" title={title} lead={lead} />
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          {/* Lets password managers file the new password under the right account. */}
          <input type="email" name="username" autoComplete="username" value={user.email ?? ""} readOnly hidden />
          {askCurrent && (
            <PasswordField
              ref={firstField}
              label="Current password"
              className="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              action={
                user.email && (
                  <button
                    type="button"
                    onClick={() => void sendReset()}
                    disabled={sendingReset || busy}
                    className="cursor-pointer text-xs font-semibold text-ink-soft underline decoration-[var(--line)] underline-offset-4 hover:text-ink disabled:cursor-default disabled:opacity-60"
                  >
                    {sendingReset ? "Sending…" : "Forgot it?"}
                  </button>
                )
              }
            />
          )}
          <PasswordField
            ref={askCurrent ? undefined : firstField}
            label={has ? "New password" : "Password"}
            hint={`At least ${PASSWORD_MIN} characters. A short phrase is easy to remember.`}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordField label="Type it again" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit" variant="solid" disabled={busy || !password || !confirm || (askCurrent && !current)}>
              <KeyRound size={15} aria-hidden /> {busy ? "Saving…" : has ? "Change password" : "Set password"}
            </Button>
            {problem && (
              <p role="alert" className="text-sm text-[var(--life-ink)]">
                {problem}
              </p>
            )}
            {saved && (
              <p role="status" className="flex items-center gap-1.5 text-sm text-ink-soft">
                <Check size={15} className="shrink-0 text-[var(--reading-ink)]" aria-hidden /> {saved}
              </p>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}

/**
 * Labelled with `for`, not by wrapping: the show/hide button inside a wrapping
 * label would be read out as part of the field's name.
 */
const PasswordField = forwardRef<
  HTMLInputElement,
  ComponentProps<typeof PasswordInput> & { label: string; hint?: string; action?: ReactNode }
>(function PasswordField({ label, hint, action, className, ...props }, ref) {
  const id = useId();
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.82rem] font-semibold text-ink-soft">
          {label}
        </label>
        {action}
      </div>
      <PasswordInput ref={ref} id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-faint">
          {hint}
        </p>
      )}
    </div>
  );
});
