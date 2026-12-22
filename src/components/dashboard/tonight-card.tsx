"use client";

import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { useMemo } from "react";
import { AddTaskToggle, TaskRow } from "@/components/tasks";
import { Card } from "@/components/ui/card";
import { TrackerBadge } from "@/components/trackers/tracker-badge";
import { useActiveTrackers, useNow, useToday, useTrackerCtx } from "@/lib/hooks";
import { amount } from "@/lib/trackers/describe";
import { TINTS } from "@/lib/trackers/meta";
import { trackerDay } from "@/lib/trackers/progress";
import { useRoomtone } from "@/lib/store";
import { format } from "date-fns";
import { timeOfDay } from "@/lib/dates";

export function TonightCard() {
  const tasks = useRoomtone((s) => s.tasks);
  const today = useToday();
  const now = useNow(60_000);
  const visible = useMemo(
    () => tasks.filter((t) => (t.done ? t.date === today : t.date <= today)).slice(0, 6),
    [tasks, today],
  );
  const tod = timeOfDay(now);
  const label = tod === "morning" || tod === "afternoon" ? "Today" : "Tonight";
  const Icon = tod === "morning" || tod === "afternoon" ? Sun : Moon;
  const left = visible.filter((t) => !t.done).length;

  return (
    <Card as="section" aria-labelledby="tonight-title" className="p-6 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="tonight-title" className="display flex items-center gap-2.5 text-[2.2rem] leading-none">
            {label}
            <Icon size={22} strokeWidth={1.4} className={tod === "morning" || tod === "afternoon" ? "text-peach" : "text-lavender"} aria-hidden />
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            {format(now, "EEEE")} · {left ? `${left} quiet ${left === 1 ? "thing" : "things"}` : "all done, rest easy"}
          </p>
        </div>
        <Link href="/plan" className="mt-1 flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-semibold text-ink hover:bg-well">
          View all <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      <ul className="mt-4" aria-label={`${label}'s tasks`}>
        <AnimatePresence initial={false}>
          {visible.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </AnimatePresence>
        {visible.length === 0 && <li className="py-6 text-center text-sm text-ink-soft">Nothing planned. Add one small thing, or simply rest.</li>}
      </ul>
      <div className="mt-3 border-t border-dashed border-line pt-3">
        <AddTaskToggle />
      </div>
      <WeeklyGoals />
    </Card>
  );
}

/** Weekly trackers, as this week's goals. */
function WeeklyGoals() {
  const trackers = useActiveTrackers();
  const ctx = useTrackerCtx();
  const today = useToday();
  const rows = useMemo(
    () => trackers.filter((t) => t.frequency === "weekly").map((t) => ({ t, day: trackerDay(t, ctx, today) })),
    [trackers, ctx, today],
  );
  if (!rows.length) return null;
  return (
    <section aria-labelledby="week-goals" className="mt-4 border-t border-line pt-4">
      <h3 id="week-goals" className="text-sm font-semibold">
        This week
      </h3>
      <ul className="mt-2 flex flex-col gap-2.5">
        {rows.map(({ t, day }) => {
          const counted = t.type === "counter" || t.type === "timer" || t.type === "number" || t.type === "list";
          const of = day.target ? `${counted ? amount(t, day.value) : day.value} of ${counted ? amount(t, day.target) : day.target}` : counted ? amount(t, day.value) : `${day.value}`;
          return (
            <li key={t.id} className="flex items-center gap-3">
              <TrackerBadge icon={t.icon} tint={t.tint} size={28} />
              <Link href={`/trackers/${encodeURIComponent(t.id)}`} className="min-w-0 flex-1 truncate text-sm hover:underline">
                {t.name}
              </Link>
              <span className="flex items-center gap-2 text-xs text-ink-soft tabular">
                <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-well-strong sm:block" aria-hidden>
                  <span className="block h-full rounded-full" style={{ width: `${day.progress * 100}%`, background: TINTS[t.tint].color }} />
                </span>
                {of}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
