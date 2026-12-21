"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Feather } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CATEGORY_ICON } from "@/components/ui/category-icon";
import { CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { useTodayStats } from "@/lib/hooks";
import { HARMONY_BONUS, touchedCategories } from "@/lib/progress";
import { useRoomtone } from "@/lib/store";
import type { Category } from "@/lib/types";

const POS: Record<Category, { cx: number; cy: number; ix: number; iy: number }> = {
  guitar: { cx: 150, cy: 92, ix: 150, iy: 50 },
  code: { cx: 96, cy: 148, ix: 52, iy: 148 },
  reading: { cx: 204, cy: 148, ix: 248, iy: 148 },
  life: { cx: 150, cy: 204, ix: 150, iy: 246 },
};

/** Circles are drawn at full size and scaled down, so growth is a transform rather than a changing radius. */
const R = 68;

export function HarmonyVenn({
  progress,
  harmony,
  pulse = 0,
  size = 300,
}: {
  progress: Record<Category, number>;
  harmony: boolean;
  /** Changes to a new value to make the circles pulse once. */
  pulse?: number;
  size?: number;
}) {
  return (
    <svg viewBox="0 0 300 296" width="100%" style={{ maxWidth: size }} className="mx-auto block" aria-hidden>
      <defs>
        <radialGradient id="harmony-core">
          <stop offset="0" stopColor="#fff6e0" stopOpacity="1" />
          <stop offset="1" stopColor="#fff6e0" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Keyed on the pulse, so a new bonus replays the swell exactly once. */}
      <motion.g
        key={pulse}
        initial={false}
        animate={pulse ? { scale: [1, 1.09, 0.98, 1] } : undefined}
        transition={{ duration: 0.8, ease: "easeInOut" }}
      >
        {CATEGORIES.map((c, i) => {
          const p = POS[c];
          const v = progress[c];
          const base = (46 + v * 22) / R;
          return (
            <motion.circle
              key={c}
              cx={p.cx}
              cy={p.cy}
              r={R}
              fill={CATEGORY_META[c].color}
              style={{ mixBlendMode: "multiply" }}
              className="dark:[mix-blend-mode:screen]!"
              initial={false}
              animate={pulse ? { scale: [base, base * 1.12, base], opacity: 0.28 + v * 0.42 } : { scale: base, opacity: 0.28 + v * 0.42 }}
              transition={pulse ? { duration: 0.7, delay: i * 0.06, ease: "easeInOut" } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
          );
        })}
        <motion.circle
          cx="150"
          cy="148"
          r={44}
          fill="url(#harmony-core)"
          initial={false}
          animate={{ scale: harmony ? 1 : 18 / 44, opacity: harmony ? 1 : 0.5 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </motion.g>
      <motion.path
        d="M0 -9 C 1.4 -1.4 1.4 -1.4 9 0 C 1.4 1.4 1.4 1.4 0 9 C -1.4 1.4 -1.4 1.4 -9 0 C -1.4 -1.4 -1.4 -1.4 0 -9 Z"
        fill={harmony ? "#f6b17a" : "var(--ink-faint)"}
        initial={false}
        animate={{ scale: harmony ? 1.4 : 0.8, rotate: harmony ? 45 : 0 }}
        style={{ x: 150, y: 148 }}
        transition={{ type: "spring", stiffness: 120, damping: 10 }}
      />
      {CATEGORIES.map((c) => {
        const Icon = CATEGORY_ICON[c];
        const p = POS[c];
        return (
          <g key={c} transform={`translate(${p.ix - 13} ${p.iy - 13})`} opacity={0.75}>
            <Icon width={26} height={26} strokeWidth={1.4} color="var(--ink)" />
          </g>
        );
      })}
    </svg>
  );
}

/** Pulses the circles when a log has just earned the harmony bonus (not on later visits). */
function useHarmonyPulse() {
  const event = useRoomtone((s) => s.sceneEvent);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    if (!event?.harmony || Date.now() - event.at > 4000) return;
    // Just after the circles have grown to today's new size.
    const t = setTimeout(() => setPulse(event.at), 450);
    return () => clearTimeout(t);
  }, [event]);
  return pulse;
}

export function HarmonyCard() {
  const { stats, progress, harmony } = useTodayStats();
  const pulse = useHarmonyPulse();
  const touched = touchedCategories(stats);
  const need = Math.max(0, 3 - touched.length);
  const line = harmony
    ? `Harmony bonus earned today, +${HARMONY_BONUS} XP.`
    : `Touch ${need} more ${need === 1 ? "area" : "areas"} today for a harmony bonus.`;
  return (
    <Card
      as="section"
      aria-labelledby="harmony-title"
      className="p-6 sm:p-7"
      style={{ backgroundImage: "radial-gradient(120% 80% at 100% 0%, color-mix(in oklab, var(--code-tint) 80%, transparent), transparent 60%)" }}
    >
      <div className="flex items-start justify-between">
        <div>
          <h2 id="harmony-title" className="display text-[2.1rem] leading-none">
            Harmony
          </h2>
          <p className="mt-2 text-sm text-ink-soft">How evenly today is spread</p>
        </div>
        <Feather size={22} strokeWidth={1.4} className="text-sage" aria-hidden />
      </div>
      <div className="mt-2">
        <HarmonyVenn progress={progress} harmony={harmony} pulse={pulse} />
      </div>
      <ul className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-sm">
        {CATEGORIES.map((c) => (
          <li key={c} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_META[c].color }} aria-hidden />
            {CATEGORY_META[c].label}
            <span className="sr-only">{Math.round(progress[c] * 100)}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-sm text-ink-soft" aria-live="polite">
        {line}
      </p>
    </Card>
  );
}
