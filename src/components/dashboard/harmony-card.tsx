"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useTodayStats } from "@/lib/hooks";
import { HARMONY_BONUS } from "@/lib/progress";
import { useRoomtone } from "@/lib/store";
import { AREAS } from "@/lib/trackers/meta";
import type { Area } from "@/lib/types";

/** Full-size circles, scaled to each category's share, so growth is a transform rather than a changing radius. */
const R = 46;
const C = 80;

/** One circle per category, evenly around the centre, starting at the top. Full circles overlap in the middle. */
function layout(areas: Area[]) {
  const n = areas.length;
  const d = n <= 1 ? 0 : n === 2 ? 26 : n === 3 ? 30 : 33;
  return areas.map((area, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { area, cx: C + Math.cos(a) * d, cy: C + Math.sin(a) * d };
  });
}

/**
 * Each category is a circle whose area is its share of today's goal: empty is a
 * dashed outline, full fills it. When all of them fill, they meet in the middle.
 */
export function HarmonyVenn({
  areas,
  progress,
  harmony,
  pulse = 0,
  size = 128,
}: {
  areas: Area[];
  progress: Partial<Record<Area, number>>;
  harmony: boolean;
  /** Changes to a new value to make the circles pulse once. */
  pulse?: number;
  size?: number;
}) {
  const spots = layout(areas);
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className="shrink-0" aria-hidden>
      <defs>
        <radialGradient id="harmony-core">
          <stop offset="0" stopColor="#fff6e0" stopOpacity="1" />
          <stop offset="1" stopColor="#fff6e0" stopOpacity="0" />
        </radialGradient>
      </defs>
      {spots.map((p) => (
        <circle key={p.area} cx={p.cx} cy={p.cy} r={R - 0.75} fill="none" stroke={AREAS[p.area].color} strokeWidth="1.5" strokeDasharray="3 4" opacity={0.8} />
      ))}
      {/* Keyed on the pulse, so a new bonus replays the swell exactly once. */}
      <motion.g key={pulse} initial={false} animate={pulse ? { scale: [1, 1.08, 0.98, 1] } : undefined} transition={{ duration: 0.8, ease: "easeInOut" }}>
        {spots.map((p) => {
          const v = Math.max(0, Math.min(1, progress[p.area] ?? 0));
          // Area, not radius, follows the share, so half full looks half full.
          const scale = Math.sqrt(v);
          return (
            <motion.circle
              key={p.area}
              cx={p.cx}
              cy={p.cy}
              r={R}
              fill={AREAS[p.area].color}
              style={{ mixBlendMode: "multiply", transformOrigin: `${p.cx}px ${p.cy}px` }}
              className="dark:[mix-blend-mode:screen]!"
              initial={false}
              animate={{ scale, opacity: 0.45 + v * 0.45 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          );
        })}
        <motion.circle
          cx={C}
          cy={C}
          r={26}
          fill="url(#harmony-core)"
          style={{ transformOrigin: `${C}px ${C}px` }}
          initial={false}
          animate={{ scale: harmony ? 1 : 0.3, opacity: harmony ? 1 : 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />
      </motion.g>
      <motion.path
        d="M0 -7 C 1.1 -1.1 1.1 -1.1 7 0 C 1.1 1.1 1.1 1.1 0 7 C -1.1 1.1 -1.1 1.1 -7 0 C -1.1 -1.1 -1.1 -1.1 0 -7 Z"
        fill={harmony ? "#f6b17a" : "var(--ink-faint)"}
        initial={false}
        animate={{ scale: harmony ? 1.4 : 0.8, rotate: harmony ? 45 : 0 }}
        style={{ x: C, y: C }}
        transition={{ type: "spring", stiffness: 120, damping: 10 }}
      />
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

const listOf = (names: string[]) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`);

export function HarmonyCard() {
  const { balance } = useTodayStats();
  const pulse = useHarmonyPulse();
  const { areas, touched, harmony } = balance;
  const need = Math.max(0, balance.need - touched.length);
  const waiting = areas.filter((a) => !touched.includes(a)).map((a) => AREAS[a].label);
  const line =
    areas.length < 2
      ? "Add a tracker in another category to start balancing your day."
      : harmony
        ? `In harmony today: +${HARMONY_BONUS} XP earned.`
        : `Log something in ${need === 1 ? "1 more category" : `${need} more categories`} for +${HARMONY_BONUS} XP. ${listOf(waiting.slice(0, 3))} ${waiting.length === 1 ? "is" : "are"} waiting.`;
  const goal = Number.isFinite(balance.need) ? balance.need : areas.length;

  return (
    <Card
      as="section"
      aria-labelledby="harmony-title"
      className="p-5 sm:p-6"
      style={{ backgroundImage: "radial-gradient(120% 80% at 100% 0%, color-mix(in oklab, var(--code-tint) 80%, transparent), transparent 60%)" }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="harmony-title" className="display text-[1.75rem] leading-none">
          Harmony
        </h2>
        {areas.length >= 2 && (
          <span className="tabular text-sm font-semibold text-ink-soft">
            {Math.min(touched.length, goal)} of {goal} categories
          </span>
        )}
      </div>
      <p className="mt-1.5 text-sm text-ink-soft">Rises when your day spreads across categories, not when one gets all the time.</p>

      <div className="mt-4 flex items-center gap-4">
        <HarmonyVenn areas={areas} progress={balance.progress} harmony={harmony} pulse={pulse} />
        <ul className="flex min-w-0 flex-1 flex-col gap-2" aria-label="Today's share of each category's goal">
          {areas.map((a) => {
            const pct = Math.round((balance.progress[a] ?? 0) * 100);
            const done = touched.includes(a);
            return (
              <li key={a} className="text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: AREAS[a].color }} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{AREAS[a].label}</span>
                  {done && <Check size={14} strokeWidth={2.4} className="shrink-0 text-ink-soft" aria-hidden />}
                  {done && <span className="sr-only">logged today,</span>}
                  <span className="w-9 shrink-0 text-right tabular text-ink-soft">{pct}%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-well-strong" aria-hidden>
                  <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: AREAS[a].color }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
        {line}
      </p>
    </Card>
  );
}
