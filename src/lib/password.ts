import { z } from "zod";

/**
 * Password rules and the words Roomtone uses when Supabase says no. Supabase
 * issues the session (a JWT access token plus a refresh token) the same way for
 * passwords as for email links, so nothing downstream changes.
 */
export const PASSWORD_MIN = 8;
/** bcrypt, which Supabase uses, ignores anything past 72 bytes. */
export const PASSWORD_MAX = 72;

export const Password = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .refine((p) => new TextEncoder().encode(p).length <= PASSWORD_MAX, "That's longer than a password can be. Try a shorter one.");

export const NewPassword = z
  .object({ password: Password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match.", path: ["confirm"] });

/**
 * Supabase can't tell the app whether an account has a password, so Roomtone
 * records it in the user's metadata whenever one is set. Accounts made with
 * email links before passwords existed simply don't have the flag.
 */
export const HAS_PASSWORD = "has_password";

/** Where password-reset links land: Settings, with the password form open. */
export const RESET_LANDING = "/settings?password=new";

type AuthErrorLike = { code?: string | null; status?: number | null; message?: string } | null | undefined;

/** Plain-language messages for the Supabase errors a password form can hit. */
export function passwordAuthMessage(error: AuthErrorLike): string {
  if (!error) return "";
  if (!error.status) return "Couldn't reach the sign-in service. Check your connection and try again.";
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password don't match.";
    case "email_not_confirmed":
      return "Confirm your email first: open the link we sent when you created the account.";
    case "weak_password":
      return `Pick a stronger password: at least ${PASSWORD_MIN} characters, ideally a short phrase.`;
    case "same_password":
      return "That's already your password. Choose a different one.";
    case "user_already_exists":
    case "email_exists":
      return "There's already an account for this email.";
    case "signup_disabled":
      return "New accounts are switched off on this copy of Roomtone.";
    case "email_address_not_authorized":
      return "This copy of Roomtone can only email its own team for now.";
    case "reauthentication_needed":
      return "For safety, changing a password needs a recent sign-in. Sign out, sign back in, then try again.";
    case "current_password_required":
      return "Enter your current password to change it.";
    case "current_password_mismatch":
      return "That isn't your current password. Try again, or use “Forgot it?” to get a reset link.";
  }
  if (error.status === 429) return "That's a lot of tries in a short while. Wait a minute, then try again.";
  return "Something went wrong on the sign-in service. Try again in a moment.";
}

/** How long "Not now" hides the add-a-password suggestion. */
export const NUDGE_SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

export const passwordNudgeKey = (userId: string) => `roomtone:u:${userId}:password-nudge`;

/** Whether to suggest adding a password: only to accounts without one, and not while snoozed. */
export function shouldNudge({ hasPassword, snoozedUntil, now }: { hasPassword: boolean; snoozedUntil: number | null; now: number }) {
  return !hasPassword && (snoozedUntil === null || now >= snoozedUntil);
}

/**
 * Opening a reset link proves you own the email, so for a short while after it
 * a new password can be chosen without the old one. Supabase stamps how each
 * session was opened, and when, in the token's `amr` claim.
 */
export const RESET_GRACE_MS = 15 * 60 * 1000;
/** Supabase's name for a session opened from a password-reset link. */
const RESET_METHODS = ["recovery"];
/** Arriving from Roomtone's own reset link, any fresh email-link session counts. */
const EMAIL_LINK_METHODS = ["recovery", "magiclink", "otp"];

/** Whether this session may skip the current password because it just came from a reset link. */
export function resetGraceApplies(amr: unknown, now: number, cameFromResetLink: boolean): boolean {
  if (!Array.isArray(amr)) return false;
  const methods = cameFromResetLink ? EMAIL_LINK_METHODS : RESET_METHODS;
  return amr.some((entry) => {
    if (typeof entry !== "object" || entry === null) return false;
    const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
    return (
      typeof method === "string" &&
      methods.includes(method) &&
      typeof timestamp === "number" &&
      now - timestamp * 1000 < RESET_GRACE_MS
    );
  });
}
