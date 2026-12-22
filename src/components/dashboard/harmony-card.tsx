"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Feather } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useTodayStats } from "@/lib/hooks";
import { HARMONY_BONUS } from "@/lib/progress";
import { useRoomtone } from "@/lib/store";
import { AREAS } from "@/lib/trackers/meta";
import type { Area } from "@/lib/types";

/** Circles are drawn at full size and scaled down, so growth is a transform rather than a changing radius. */
const R = 68;
const CX = 150;
const CY = 148;

/** One circle per area, evenly around the centre, starting at the top. */
function layout(areas: Area[]) {
  const n = areas.length;
  const d = n <= 1 ? 0 : n === 2 ? 40 : n === 3 ? 50 : 56;
  return areas.map((area, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { area, cx: CX + Math.cos(a) * d, cy: CY + Math.sin(a) * d, ix: CX + Math.cos(a) * 98, iy: CY + Math.sin(a) * 98 };
  });
}

export function HarmonyVenn({
  areas,
  progress,
  harmony,
  pulse = 0,
  size = 300,
}: {
  areas: Area[];
  progress: Partial<Record<Area, number>>;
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
        {layout(areas).map((p, i) => {
          const v = progress[p.area] ?? 0;
          const base = (46 + v * 22) / R;
          return (
            <motion.circle
              key={p.area}
              cx={p.cx}
              cy={p.cy}
              r={R}
              fill={AREAS[p.area].color}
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
      {layout(areas).map((p) => {
        const Icon = AREAS[p.area].icon;
        const s = areas.length > 5 ? 22 : 26;
        return (
          <g key={p.area} transform={`translate(${p.ix - s / 2} ${p.iy - s / 2})`} opacity={0.75}>
            <Icon width={s} height={s} strokeWidth={1.4} color="var(--ink)" />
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
  const { balance } = useTodayStats();
  const pulse = useHarmonyPulse();
  const { areas, touched, harmony } = balance;
  const need = Math.max(0, balance.need - touched.length);
  const line =
    areas.length < 2
      ? "Add a tracker from another area to start balancing your day."
      : harmony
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
        <HarmonyVenn areas={areas} progress={balance.progress} harmony={harmony} pulse={pulse} />
      </div>
      <ul className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-sm">
        {areas.map((a) => (
          <li key={a} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: AREAS[a].color }} aria-hidden />
            {AREAS[a].label}
            <span className="sr-only">
              {Math.round((balance.progress[a] ?? 0) * 100)}%{touched.includes(a) ? ", touched today" : ""}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-sm text-ink-soft" aria-live="polite">
        {line}
      </p>
    </Card>
  );
}
