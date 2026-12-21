"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * A round checkbox. Checking it fades the outline away, swells a soft fill in
 * and then draws the tick; unchecking reverses it, quicker.
 */
export function CheckCircle({
  checked,
  onToggle,
  label,
  color = "var(--sage)",
  className,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  color?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const t = (seconds: number, delay = 0) => (reduce ? { duration: 0 } : { duration: seconds, ease: EASE, delay });
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn("group relative grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full", className)}
    >
      <span className="relative grid h-[26px] w-[26px] place-items-center">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full border-[1.6px] border-ink-faint/60 group-hover:border-ink-soft"
          initial={false}
          animate={{ opacity: checked ? 0 : 1 }}
          transition={t(0.2)}
        />
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{ background: color, boxShadow: `0 6px 14px -6px ${color}` }}
          initial={false}
          animate={{ scale: checked ? 1 : 0.4, opacity: checked ? 1 : 0 }}
          transition={t(checked ? 0.28 : 0.18)}
        />
        <svg viewBox="0 0 24 24" className="relative h-[15px] w-[15px]" fill="none" aria-hidden>
          <motion.path
            d="M5 12.6 9.4 17 19 7.4"
            stroke="#fff"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={{ pathLength: t(checked ? 0.32 : 0.12, checked ? 0.12 : 0), opacity: t(0.1, checked ? 0.12 : 0) }}
          />
        </svg>
      </span>
    </button>
  );
}
