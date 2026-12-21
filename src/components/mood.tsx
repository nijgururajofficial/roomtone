"use client";

import type { Mood } from "@/lib/types";
import { cn } from "@/lib/utils";

export const MOODS: { value: Mood; label: string; color: string; mouth: string }[] = [
  { value: 1, label: "Heavy", color: "var(--sky)", mouth: "M9 17 C 11 14.5 13 14.5 15 17" },
  { value: 2, label: "Low", color: "var(--lavender)", mouth: "M9 16.2 C 11 15 13 15 15 16.2" },
  { value: 3, label: "Okay", color: "var(--sage)", mouth: "M9 15.5 L 15 15.5" },
  { value: 4, label: "Good", color: "var(--peach)", mouth: "M9 14.8 C 11 16.6 13 16.6 15 14.8" },
  { value: 5, label: "Glowing", color: "var(--rose)", mouth: "M8.5 14 C 10.5 18 13.5 18 15.5 14" },
];

export function MoodFace({ mood, size = 28 }: { mood: Mood; size?: number }) {
  const m = MOODS[mood - 1];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="11" fill={m.color} />
      <circle cx="9" cy="10" r="1.2" fill="#4b2e4f" />
      <circle cx="15" cy="10" r="1.2" fill="#4b2e4f" />
      <path d={m.mouth} stroke="#4b2e4f" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function MoodPicker({ value, onChange }: { value?: Mood; onChange: (m: Mood) => void }) {
  return (
    <div role="radiogroup" aria-label="Mood" className="grid grid-cols-5 gap-2">
      {MOODS.map((m) => {
        const selected = value === m.value;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(m.value)}
            className={cn(
              "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl py-2.5 text-xs font-semibold transition-all",
              selected ? "bg-card text-ink shadow-soft" : "text-ink-soft hover:bg-well",
            )}
          >
            <span className={cn("transition-transform", selected && "scale-110")}>
              <MoodFace mood={m.value} size={32} />
            </span>
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
