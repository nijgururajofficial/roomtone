"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function ProgressRing({
  value,
  color,
  size = 88,
  stroke = 7,
  label,
  children,
}: {
  value: number;
  color: string;
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  const reduce = useReducedMotion();
  // The arc is drawn with stroke-dashoffset: the one non-transform property we
  // animate, because a ring that fills can't be drawn any other way.
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--well-strong)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={reduce ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div
        className="absolute grid place-items-center rounded-full bg-card-strong shadow-[inset_0_1px_0_var(--card-edge)]"
        style={{ inset: stroke + 3 }}
      >
        <motion.span
          key={Math.round(v * 100)}
          className="grid place-items-center"
          initial={{ scale: 0.9, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.span>
      </div>
    </div>
  );
}
