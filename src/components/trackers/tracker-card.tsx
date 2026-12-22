"use client";

import Link from "next/link";
import { Bell, CalendarDays, Repeat } from "lucide-react";
import { subDays } from "date-fns";
import { useMemo } from "react";
import { Chip } from "@/components/ui/pill";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Sparkline } from "@/components/ui/sparkline";
import { lastNDays } from "@/lib/dates";
import { useNow, useToday, useTrackerCtx } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { daySummary, frequencyLabel, isOverdue, ringText } from "@/lib/trackers/describe";
import { templateFor } from "@/lib/trackers/library";
import { TINTS } from "@/lib/trackers/meta";
import { trackerDay, type TrackerCtx } from "@/lib/trackers/progress";
import type { Tracker } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QuickAction } from "./quick-action";
import { TrackerBadge } from "./tracker-badge";

export const trackerHref = (t: Tracker) => `/trackers/${encodeURIComponent(t.id)}`;

/** Seven days of a tracker, as 0–1 values for a sparkline. */
export function weekScores(t: Tracker, ctx: TrackerCtx, end: Date) {
  return lastNDays(7, end).map((d) => trackerDay(t, ctx, d).score);
}

/** Context for trackers that live on a richer page: the song in progress, the open project, the current book. */
function useLinkedDetail(t: Tracker) {
  const tpl = templateFor(t);
  const song = useRoomtone((s) => s.songs.find((x) => x.status === "learning"));
  const project = useRoomtone((s) => s.projects.find((p) => p.status === "active"));
  const book = useRoomtone((s) => s.books.find((b) => b.status === "reading"));
  switch (tpl?.id) {
    case "guitar":
      return song?.title;
    case "deep-work":
      return project?.name;
    case "books":
      return book ? `${book.title}, p. ${book.currentPage}` : undefined;
    default:
      return undefined;
  }
}

export function TrackerCard({ tracker: t }: { tracker: Tracker }) {
  const ctx = useTrackerCtx();
  const today = useToday();
  const now = useNow(60_000);
  const tint = TINTS[t.tint];
  const detail = useLinkedDetail(t);

  const { day, week, prev, days } = useMemo(() => {
    const end = new Date();
    const week = weekScores(t, ctx, end);
    return {
      day: trackerDay(t, ctx, today),
      week,
      prev: weekScores(t, ctx, subDays(end, 7)),
      days: lastNDays(7, end).filter((d) => trackerDay(t, ctx, d).touched).length,
    };
  }, [t, ctx, today]);

  const summary = daySummary(t, day, today);
  const subtitle = detail ? `${detail} · ${summary}` : summary;
  const overdue = isOverdue(t, day, today, now);
  const pct = Math.round(day.progress * 100);

  let chip: { icon: typeof Bell; text: string; short: string };
  if (t.reminder && day.due && day.progress < 1) {
    chip = { icon: Bell, text: overdue ? `Due since ${t.reminder}` : `Reminder at ${t.reminder}`, short: overdue ? "Due now" : t.reminder };
  } else if (t.frequency === "daily") {
    chip = { icon: Repeat, text: `${days} of the last 7 days`, short: `${days}/7 days` };
  } else {
    const f = frequencyLabel(t);
    chip = { icon: CalendarDays, text: f, short: f };
  }
  const ChipIcon = chip.icon;

  return (
    <article
      className="card group relative flex h-full min-w-0 flex-col overflow-hidden has-[.rt-stretch:focus-visible]:outline-2 has-[.rt-stretch:focus-visible]:outline-offset-2 has-[.rt-stretch:focus-visible]:outline-[var(--focus)]"
      style={{
        backgroundImage: `linear-gradient(170deg, ${tint.tint} 0%, color-mix(in oklab, ${tint.tint} 45%, transparent) 55%, transparent 100%)`,
      }}
    >
      <div className="flex items-start justify-between gap-2 p-4 pb-0 sm:p-5 sm:pb-0">
        <TrackerBadge icon={t.icon} tint={t.tint} size={52} className="max-sm:h-11! max-sm:w-11!" />
        <ProgressRing value={day.progress} color={tint.color} size={78} stroke={6} label={`${t.name}: ${pct}% of ${t.frequency === "weekly" ? "this week's" : "today's"} goal`}>
          <span className="display text-[1.15rem] tabular">{ringText(t, day)}</span>
        </ProgressRing>
      </div>
      <div className="px-4 pt-3 sm:px-5">
        <h3 className="display line-clamp-2 text-[1.6rem] leading-[1.05] break-words sm:text-[2rem]">
          <Link href={trackerHref(t)} className="rt-stretch outline-none after:absolute after:inset-0 after:content-['']">
            {t.name}
          </Link>
        </h3>
        <p className="mt-1.5 truncate text-[0.82rem] text-ink-soft sm:text-sm">{subtitle}</p>
      </div>
      <div className="mt-1 h-14 sm:h-16" aria-hidden>
        <Sparkline values={week} previous={prev} color={tint.color} label={`${t.name} this week`} />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-4 sm:px-5 sm:pb-5">
        <Chip className={cn("min-w-0 max-sm:h-7 max-sm:px-2 max-sm:text-[0.7rem]", overdue && "text-ink")}>
          <ChipIcon size={14} style={{ color: tint.ink }} aria-hidden />
          <span className="truncate sm:hidden">{chip.short}</span>
          <span className="truncate max-sm:hidden">{chip.text}</span>
        </Chip>
        <div className="relative z-10">
          <QuickAction tracker={t} day={day} compact />
        </div>
      </div>
    </article>
  );
}

/**
 * A tracker on one line, for Today's rows view and the category pages: the
 * ring around its icon, what today holds, and the same one-tap action.
 */
export function TrackerLine({ tracker: t }: { tracker: Tracker }) {
  const ctx = useTrackerCtx();
  const today = useToday();
  const detail = useLinkedDetail(t);
  const day = useMemo(() => trackerDay(t, ctx, today), [t, ctx, today]);
  const tint = TINTS[t.tint];
  const summary = daySummary(t, day, today);
  const pct = Math.round(day.progress * 100);
  return (
    <li className="relative flex min-w-0 items-center gap-3 rounded-[22px] p-2.5 pr-3 transition-colors hover:bg-well has-[.rt-stretch:focus-visible]:outline-2 has-[.rt-stretch:focus-visible]:outline-offset-2 has-[.rt-stretch:focus-visible]:outline-[var(--focus)]">
      <ProgressRing value={day.progress} color={tint.color} size={50} stroke={4} label={`${t.name}: ${pct}% of ${t.frequency === "weekly" ? "this week's" : "today's"} goal`}>
        <TrackerBadge icon={t.icon} tint={t.tint} size={34} />
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <Link href={trackerHref(t)} className="rt-stretch block truncate font-semibold outline-none after:absolute after:inset-0 after:content-['']">
          {t.name}
        </Link>
        <p className="truncate text-[0.82rem] text-ink-soft sm:text-sm">{detail ? `${detail} · ${summary}` : summary}</p>
      </div>
      <div className="relative z-10 shrink-0">
        <QuickAction tracker={t} day={day} compact />
      </div>
    </li>
  );
}
