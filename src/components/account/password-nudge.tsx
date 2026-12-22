"use client";

import { KeyRound } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { EASE_OUT } from "@/components/ui/motion";
import { useAccount } from "@/lib/account";
import { useNow } from "@/lib/hooks";
import { NUDGE_SNOOZE_MS, passwordNudgeKey, shouldNudge } from "@/lib/password";

// localStorage doesn't announce changes to the tab that made them, so snoozing does.
const CHANGED = "roomtone:password-nudge";
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGED, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGED, cb);
  };
};

/**
 * Suggests a password to accounts that have only used email links (everyone who
 * joined before passwords existed). Shown on Today, never more than once a fortnight.
 */
export function PasswordNudge() {
  const mode = useAccount((s) => s.mode);
  const phase = useAccount((s) => s.phase);
  const user = useAccount((s) => s.user);
  const now = useNow(60_000).getTime();
  const key = user ? passwordNudgeKey(user.id) : null;
  const stored = useSyncExternalStore(
    subscribe,
    () => (key ? localStorage.getItem(key) : null),
    () => "server",
  );

  if (mode !== "account" || phase !== "ready" || !user || !key || stored === "server") return null;
  const snoozedUntil = stored ? Number(stored) : null;
  if (!shouldNudge({ hasPassword: user.hasPassword, snoozedUntil, now })) return null;

  const snooze = () => {
    localStorage.setItem(key, String(Date.now() + NUDGE_SNOOZE_MS));
    window.dispatchEvent(new Event(CHANGED));
  };

  return (
    <motion.aside
      aria-label="Add a password"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.5 }}
      className="card mb-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-5 lg:mb-6"
      style={{ backgroundImage: "linear-gradient(110deg, var(--code-tint), transparent 70%)" }}
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center self-start rounded-full bg-[var(--code-tint)] text-[var(--code-ink)] sm:self-center" aria-hidden>
        <KeyRound size={19} />
      </span>
      <div>
        <p className="font-semibold">Add a password?</p>
        <p className="text-sm text-ink-soft">
          You sign in with email links right now. With a password you can sign in straight away, on any device.
        </p>
      </div>
      <div className="col-start-2 -ml-1 flex items-center gap-1 sm:col-start-3 sm:ml-0">
        <Button asChild variant="solid" size="sm">
          <Link href="/settings?password=add">Set a password</Link>
        </Button>
        <Button variant="ghost" size="sm" onClick={snooze}>
          Not now
        </Button>
      </div>
    </motion.aside>
  );
}
