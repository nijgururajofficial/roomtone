"use client";

import Link from "next/link";
import { Pause, Play, Square } from "lucide-react";
import { TIMER_META } from "@/lib/categories";
import { useTimerElapsed } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { cn } from "@/lib/utils";

export function formatClock(ms: number) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const TIMER_HREF = { guitar: "/music", singing: "/music", coding: "/code", reading: "/reading" } as const;

export function TimerChip({ className }: { className?: string }) {
  const timer = useRoomtone((s) => s.timer);
  const pause = useRoomtone((s) => s.pauseTimer);
  const resume = useRoomtone((s) => s.resumeTimer);
  const stop = useRoomtone((s) => s.stopTimer);
  const elapsed = useTimerElapsed();
  if (!timer) return null;
  const meta = TIMER_META[timer.kind];
  const running = !!timer.startedAt;
  return (
    <div
      className={cn("flex items-center gap-1 rounded-full py-1 pl-4 pr-1", className)}
      style={{ background: `var(--${meta.category}-tint)`, color: `var(--${meta.category}-ink)` }}
    >
      <Link href={TIMER_HREF[timer.kind]} className="min-w-0 flex-1 py-1">
        <span className="block truncate text-[0.72rem] font-semibold">{meta.label}</span>
        <span className="block font-mono text-sm tabular" aria-live="off">
          {formatClock(elapsed)}
        </span>
      </Link>
      <button
        type="button"
        onClick={running ? pause : resume}
        className="grid h-10 w-10 cursor-pointer place-items-center rounded-full hover:bg-white/40"
        aria-label={running ? "Pause timer" : "Resume timer"}
      >
        {running ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <button
        type="button"
        onClick={() => stop(true)}
        className="grid h-10 w-10 cursor-pointer place-items-center rounded-full hover:bg-white/40"
        aria-label="Stop and save"
      >
        <Square size={14} />
      </button>
    </div>
  );
}
