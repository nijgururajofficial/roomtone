"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CircleCheck, Droplet, EighthNotes } from "lucide-react";
import { useMemo } from "react";
import { CategoryBadge } from "@/components/ui/category-icon";
import { Chip } from "@/components/ui/pill";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Sparkline } from "@/components/ui/sparkline";
import { CATEGORY_META } from "@/lib/categories";
import { useToday, useTodayStats } from "@/lib/hooks";
import { daysTouched, rhythm } from "@/lib/progress";
import { lifeProgress, walkInHealth } from "@/lib/trackers/progress";
import { useRoomtone } from "@/lib/store";
import type { Category } from "@/lib/types";
import { formatMinutes, plural } from "@/lib/utils";
import { subDays } from "date-fns";

export function CategoryCard({ category }: { category: Category }) {
  const m = CATEGORY_META[category];
  const { stats, progress, goals } = useTodayStats();
  const today = useToday();
  const logs = useRoomtone((s) => s.logs);
  const songs = useRoomtone((s) => s.songs);
  const projects = useRoomtone((s) => s.projects);
  const books = useRoomtone((s) => s.books);
  const tasks = useRoomtone((s) => s.tasks);
  const walkHealth = useRoomtone((s) => walkInHealth(s.trackers));

  const { week, prev, touched } = useMemo(() => {
    const now = new Date();
    return {
      week: rhythm(logs, goals, 7, now).map((d) => d[category]),
      prev: rhythm(logs, goals, 7, subDays(now, 7)).map((d) => d[category]),
      touched: daysTouched(logs, category, 7, now),
    };
  }, [logs, goals, category]);

  let subtitle = "";
  let chip: { icon: typeof Droplet; text: string; short: string };
  switch (category) {
    case "guitar": {
      const song = songs.find((s) => s.status === "learning") ?? songs[0];
      subtitle = `${song?.title ?? "Practice"} · ${formatMinutes(stats.guitarMin + stats.singingMin)}`;
      chip = { icon: EighthNotes, text: `Played ${touched} of 7 days`, short: `${touched} of 7 days` };
      break;
    }
    case "code": {
      const project = projects.find((p) => p.status === "active");
      const left = tasks.filter((t) => t.category === "code" && !t.done && t.date <= today).length;
      subtitle = `${project?.name ?? "Deep work"} · ${formatMinutes(stats.codeMin)}`;
      chip = { icon: CircleCheck, text: left ? `${plural(left, "task")} left` : "Clear for today", short: left ? `${left} left` : "All clear" };
      break;
    }
    case "reading": {
      const book = books.find((b) => b.status === "reading");
      const togo = Math.max(0, Math.ceil(goals.pages - stats.pages - stats.readMin / 2));
      subtitle = book ? `${book.title} · p. ${book.currentPage}` : `${stats.pages} pages today`;
      chip = { icon: BookOpen, text: togo ? `${togo} pages to go tonight` : "Goal met, read for joy", short: togo ? `${togo} to go` : "Goal met" };
      break;
    }
    case "life": {
      const walked = !walkHealth && stats.walkMin >= goals.walkMin;
      const basics = [stats.sleep != null, stats.water >= goals.water, walked, stats.checkedIn].filter(Boolean).length;
      subtitle = `Little things · ${basics + stats.little} done`;
      chip = { icon: Droplet, text: `${Math.min(stats.water, goals.water)} of ${goals.water} glasses`, short: `${Math.min(stats.water, goals.water)}/${goals.water} glasses` };
      break;
    }
  }
  const ChipIcon = chip.icon;
  const value = category === "life" ? lifeProgress(stats, goals, walkHealth) : progress[category];
  const pct = Math.round(value * 100);

  return (
    <Link
      href={m.href}
      className="card group flex h-full min-w-0 flex-col overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(170deg, ${m.tint} 0%, color-mix(in oklab, ${m.tint} 45%, transparent) 55%, transparent 100%)`,
      }}
      aria-label={`${m.label}: ${pct}% of today's goal. ${subtitle}. ${chip.text}.`}
    >
      <div className="flex items-start justify-between gap-2 p-4 pb-0 sm:p-5 sm:pb-0">
        <CategoryBadge category={category} size={52} className="max-sm:h-11! max-sm:w-11!" />
        <ProgressRing value={value} color={m.color} size={78} stroke={6} label={`${pct}% of today's ${m.label.toLowerCase()} goal`}>
          <span className="display text-[1.15rem] tabular">{pct}%</span>
        </ProgressRing>
      </div>
      <div className="px-4 pt-3 sm:px-5">
        <h3 className="display text-[1.6rem] leading-none sm:text-[2rem]">{m.label}</h3>
        <p className="mt-1.5 truncate text-[0.82rem] text-ink-soft sm:text-sm">{subtitle}</p>
      </div>
      <div className="mt-1 h-14 sm:h-16" aria-hidden>
        <Sparkline values={week} previous={prev} color={m.color} label={`${m.label} this week`} />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-4 sm:px-5 sm:pb-5">
        <Chip className="min-w-0 max-sm:h-7 max-sm:px-2 max-sm:text-[0.7rem]">
          <ChipIcon size={14} style={{ color: m.ink }} aria-hidden />
          <span className="truncate sm:hidden">{chip.short}</span>
          <span className="truncate max-sm:hidden">{chip.text}</span>
        </Chip>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-card-strong text-ink-soft transition-transform duration-300 group-hover:translate-x-0.5 max-sm:hidden" aria-hidden>
          <ArrowRight size={16} />
        </span>
      </div>
    </Link>
  );
}

/** Life on one line, for Today's rows view. */
export function LifeLine() {
  const m = CATEGORY_META.life;
  const { stats, goals } = useTodayStats();
  const walkHealth = useRoomtone((s) => walkInHealth(s.trackers));
  const value = lifeProgress(stats, goals, walkHealth);
  const pct = Math.round(value * 100);
  const walked = !walkHealth && stats.walkMin >= goals.walkMin;
  const done = [stats.sleep != null, stats.water >= goals.water, walked, stats.checkedIn].filter(Boolean).length + stats.little;
  return (
    <li className="relative flex min-w-0 items-center gap-3 rounded-[22px] p-2.5 pr-3 transition-colors hover:bg-well has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-[var(--focus)]">
      <ProgressRing value={value} color={m.color} size={50} stroke={4} label={`Life: ${pct}% of today's basics`}>
        <CategoryBadge category="life" size={34} />
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <Link href={m.href} className="block truncate font-semibold outline-none after:absolute after:inset-0 after:content-['']">
          Life
        </Link>
        <p className="truncate text-[0.82rem] text-ink-soft sm:text-sm">
          {Math.min(stats.water, goals.water)} of {goals.water} glasses · {plural(done, "little thing")} done
        </p>
      </div>
      <ArrowRight size={16} className="shrink-0 text-ink-soft" aria-hidden />
    </li>
  );
}
