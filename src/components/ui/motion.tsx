"use client";

import { motion, useReducedMotion, type Transition } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared UI motion. Everything here moves with transform and opacity only and
 * finishes inside half a second. MotionConfig (reducedMotion="user") turns the
 * movement off for people who ask for less, leaving just the fades.
 */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const QUICK: Transition = { duration: 0.24, ease: EASE_OUT };

/** Fades and rises into place. `index` staggers siblings 80ms apart. */
export function Rise({ index = 0, className, children }: { index?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 32, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.48, ease: EASE_OUT, delay: Math.min(index, 8) * 0.08 }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Lifts a card a few pixels on hover and, for cards that are one big control,
 * presses it down a touch on tap. The deeper shadow fades in on its own layer
 * so only opacity changes, never the shadow itself.
 */
export function Lift({ tap = false, className, children }: { tap?: boolean; className?: string; children: ReactNode }) {
  // Reduced motion: the card stays put and only the shadow answers the pointer.
  const still = useReducedMotion() ?? false;
  return (
    <motion.div
      className={cn("relative isolate h-full", className)}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap={tap ? "tap" : undefined}
      variants={still ? undefined : { rest: { y: 0, scale: 1 }, hover: { y: -6, scale: 1.01 }, tap: { y: -2, scale: 0.97 } }}
      transition={QUICK}
    >
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[var(--radius-card)] shadow-lift"
        variants={{ rest: { opacity: 0 }, hover: { opacity: 1 }, tap: { opacity: 0.6 } }}
        transition={QUICK}
      />
      {children}
    </motion.div>
  );
}
