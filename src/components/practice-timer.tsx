"use client";

import Link from "next/link";
import { Pause, Play, Square, X } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { formatClock } from "@/components/shell/timer-chip";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { TIMER_META } from "@/lib/categories";
import { useTimerElapsed } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { timerLook } from "@/lib/trackers/timer";
import type { PracticeKind } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PracticeTimer({ kinds, labelPlaceholder }: { kinds: PracticeKind[]; labelPlaceholder?: string }) {
  const timer = useRoomtone((s) => s.timer);
  const trackers = useRoomtone((s) => s.trackers);
  const start = useRoomtone((s) => s.startTimer);
  const pause = useRoomtone((s) => s.pauseTimer);
  const resume = useRoomtone((s) => s.resumeTimer);
  const stop = useRoomtone((s) => s.stopTimer);
  const logActivity = useRoomtone((s) => s.logActivity);
  const elapsed = useTimerElapsed();
  const [kind, setKind] = useState<PracticeKind>(kinds[0]);
  const [label, setLabel] = useState("");
  const [manual, setManual] = useState("15");

  const ours = timer && timer.kind !== "tracker" && kinds.includes(timer.kind) ? timer.kind : null;
  const meta = TIMER_META[ours ?? kind];
  const running = !!timer?.startedAt;

  if (timer && !ours) {
    const other = timerLook(timer, trackers);
    return (
      <div className="rounded-[22px] bg-well p-5 text-sm text-ink-soft">
        {other.label} is running.{" "}
        <Link href={other.href} className="font-semibold text-ink underline decoration-ink-faint underline-offset-4">
          Go to it
        </Link>{" "}
        or stop it first. One timer at a time keeps things simple.
      </div>
    );
  }

  return (
    <div>
      {!timer && kinds.length > 1 && (
        <div role="radiogroup" aria-label="What are you practicing?" className="mb-5 inline-flex rounded-full bg-well p-1">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "h-9 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors",
                kind === k ? "bg-card-strong text-ink shadow-soft" : "text-ink-soft hover:text-ink",
              )}
            >
              {TIMER_META[k].label.replace(" practice", "")}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-4">
        <motion.div
          className="font-mono text-[3.4rem] leading-none tracking-tight tabular sm:text-[4rem]"
          animate={running ? { opacity: [1, 0.82, 1] } : { opacity: 1 }}
          transition={running ? { duration: 4, repeat: Infinity, ease: "easeInOut" } : undefined}
          role="timer"
          aria-label={`${meta.label}: ${formatClock(elapsed)}`}
        >
          {formatClock(elapsed)}
        </motion.div>
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        {timer ? (timer.label ? timer.label : `Saves as ${meta.label.toLowerCase()}`) : `Saves as ${meta.label.toLowerCase()}`}
      </p>

      {!timer && labelPlaceholder && (
        <Input className="mt-4" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={labelPlaceholder} aria-label="What you're working on" />
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {!timer ? (
          <Button variant="solid" onClick={() => start(kind, label.trim() || undefined)}>
            <Play size={16} /> Start
          </Button>
        ) : (
          <>
            <Button variant="solid" onClick={running ? pause : resume}>
              {running ? <Pause size={16} /> : <Play size={16} />}
              {running ? "Pause" : "Resume"}
            </Button>
            <Button variant="soft" onClick={() => stop(true)}>
              <Square size={14} /> Stop and save
            </Button>
            <Button variant="ghost" onClick={() => stop(false)}>
              <X size={16} /> Discard
            </Button>
          </>
        )}
      </div>

      {!timer && (
        <form
          className="mt-5 flex items-center gap-2 border-t border-dashed border-line pt-4 text-sm text-ink-soft"
          onSubmit={(e) => {
            e.preventDefault();
            logActivity({ type: TIMER_META[kind].type, minutes: Number(manual), note: label.trim() || undefined });
          }}
        >
          <span>Already did it?</span>
          <Select value={manual} onChange={(e) => setManual(e.target.value)} className="h-9 w-24 text-sm" aria-label="Minutes">
            {[5, 10, 15, 20, 30, 45, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </Select>
          <Button type="submit" size="sm" variant="soft">
            Log it
          </Button>
        </form>
      )}
    </div>
  );
}
