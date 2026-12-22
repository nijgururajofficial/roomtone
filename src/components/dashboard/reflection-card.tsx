"use client";

import { ArrowRight, Feather } from "lucide-react";
import { MoodFace } from "@/components/mood";
import { ReflectionDialog } from "@/components/reflection-dialog";
import { useHydrated, useNow, useToday } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";

function OpenBook() {
  return (
    <svg width="72" height="60" viewBox="0 0 72 60" fill="none" aria-hidden>
      <path d="M48 8 C 52 4 58 4 62 7" stroke="var(--ink)" strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M54 4 a4 4 0 1 0 5 5 a5 5 0 1 1 -5 -5 Z" fill="#f6cf74" />
      <path d="M36 22 C 28 16 16 15 6 18 L 6 50 C 16 47 28 48 36 54 Z" fill="#fff8ee" stroke="#c9a6b8" strokeWidth="1.3" />
      <path d="M36 22 C 44 16 56 15 66 18 L 66 50 C 56 47 44 48 36 54 Z" fill="#fff3e6" stroke="#c9a6b8" strokeWidth="1.3" />
      <g stroke="#d9bfcc" strokeWidth="1.1" strokeLinecap="round">
        <path d="M12 26 C 18 24 24 24 30 26" />
        <path d="M12 32 C 18 30 24 30 30 32" />
        <path d="M12 38 C 18 36 22 36 26 37" />
        <path d="M42 26 C 48 24 54 24 60 26" />
        <path d="M42 32 C 48 30 54 30 60 32" />
      </g>
      <circle cx="12" cy="8" r="1.4" fill="var(--rose)" />
      <circle cx="24" cy="4" r="1" fill="var(--lavender)" />
    </svg>
  );
}

/** From five, the reflection card opens up; before that it waits as one line. */
const EVENING = 17;

export function ReflectionCard() {
  const today = useToday();
  const now = useNow(60_000);
  const hydrated = useHydrated();
  const checkIn = useRoomtone((s) => s.checkIns.find((c) => c.date === today));
  const loggedToday = useRoomtone((s) => s.logs.some((l) => l.date === today) || s.trackerEntries.some((e) => e.date === today));
  // Folded until evening or the first thing logged today, so the morning stays short.
  const folded = hydrated && !checkIn && !loggedToday && now.getHours() < EVENING;

  if (folded) {
    return (
      <ReflectionDialog>
        <button type="button" className="card group flex w-full cursor-pointer items-center gap-3 px-5 py-3.5 text-left">
          <Feather size={18} strokeWidth={1.6} className="shrink-0 text-ink-soft" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Evening reflection</span>
            <span className="block text-sm text-ink-soft">Opens up tonight. Tap to write now.</span>
          </span>
          <ArrowRight size={16} className="shrink-0 text-ink-soft transition-transform group-hover:translate-x-0.5" aria-hidden />
        </button>
      </ReflectionDialog>
    );
  }

  return (
    <ReflectionDialog>
      <button
        type="button"
        className="card group flex w-full cursor-pointer items-center gap-4 p-5 text-left"
        style={{ backgroundImage: "linear-gradient(110deg, var(--guitar-tint), color-mix(in oklab, var(--life-tint) 70%, transparent))" }}
      >
        <OpenBook />
        <span className="min-w-0 flex-1">
          <span className="display block text-[1.55rem] leading-tight">Evening reflection</span>
          <span className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
            {checkIn ? (
              <>
                <MoodFace mood={checkIn.mood} size={18} /> Saved for tonight. Tap to revisit.
              </>
            ) : (
              "Two minutes, before bed"
            )}
          </span>
        </span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-card-strong transition-transform group-hover:translate-x-0.5" aria-hidden>
          <ArrowRight size={17} />
        </span>
      </button>
    </ReflectionDialog>
  );
}
