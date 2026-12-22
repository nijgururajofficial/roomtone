"use client";

import { format } from "date-fns";
import { useMemo } from "react";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHead } from "@/components/ui/section";
import { CATEGORY_META } from "@/lib/categories";
import { daysAgo, fromKey } from "@/lib/dates";
import { useToday, useTrackerCtx } from "@/lib/hooks";
import { levelFor } from "@/lib/progress";
import { useRoomtone } from "@/lib/store";
import { harmonyDays, totalXp } from "@/lib/trackers/progress";

export default function ArchivePage() {
  const today = useToday();
  const ctx = useTrackerCtx();
  const trackers = useRoomtone((s) => s.trackers);
  const books = useRoomtone((s) => s.books);
  const songs = useRoomtone((s) => s.songs);
  const shipped = useRoomtone((s) => s.shipped);
  const tasks = useRoomtone((s) => s.tasks);
  const intentions = useRoomtone((s) => s.intentions);

  const data = useMemo(() => {
    const xp = totalXp(ctx, trackers);
    const days = [...new Set([...ctx.logs.map((l) => l.date), ...ctx.entries.map((e) => e.date)])];
    const monthAgo = daysAgo(30, fromKey(today));
    return {
      xp,
      level: levelFor(xp),
      harmonyDays: harmonyDays(ctx, trackers, days),
      activeDays: days.length,
      finished: books.filter((b) => b.status === "finished").sort((a, b) => ((a.finishedOn ?? "") < (b.finishedOn ?? "") ? 1 : -1)),
      performable: songs.filter((s) => s.status === "performable"),
      done: tasks.filter((t) => t.done && t.date >= monthAgo).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)),
      pastIntentions: Object.entries(intentions)
        .filter(([d, t]) => t && d < today)
        .sort((a, b) => (a[0] < b[0] ? 1 : -1)),
    };
  }, [ctx, trackers, books, songs, tasks, intentions, today]);

  const stats: [string, string][] = [
    ["Level", `${data.level.level}`],
    ["Total XP", data.xp.toLocaleString()],
    ["Days with harmony", `${data.harmonyDays}`],
    ["Days you showed up", `${data.activeDays}`],
    ["Books finished", `${data.finished.length}`],
    ["Things shipped", `${shipped.length}`],
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Archive" lead="Keepsakes from slower days. Proof that small things add up." focus={PAGE_FOCUS.archive} />

      <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
        {stats.map(([k, v]) => (
          <Card key={k} className="px-5 py-4">
            <dt className="text-sm text-ink-soft">{k}</dt>
            <dd className="display mt-1 text-[2rem] leading-none tabular">{v}</dd>
          </Card>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6">
          <SectionHead title="Finished books" />
          {data.finished.length === 0 ? (
            <EmptyState title="None yet" hint="Your first finished book will rest here." />
          ) : (
            <ul className="flex flex-col gap-3">
              {data.finished.map((b) => (
                <li key={b.id} className="flex items-center gap-3">
                  <span className="h-11 w-7 shrink-0 rounded-r-md rounded-l-sm" style={{ background: `oklch(0.62 0.07 ${b.hue ?? 280})` }} aria-hidden />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{b.title}</p>
                    <p className="text-xs text-ink-soft">
                      {b.author}
                      {b.finishedOn ? ` · ${format(fromKey(b.finishedOn), "MMM d")}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-6">
          <SectionHead title="Songs you can play" />
          {data.performable.length === 0 ? (
            <EmptyState title="Getting there" hint="Move a song to Performable on the Music page." />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {data.performable.map((s) => (
                <li key={s.id}>
                  <p className="display text-lg leading-tight">{s.title}</p>
                  {s.artist && <p className="text-xs text-ink-soft">{s.artist}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-6">
          <SectionHead title="Shipped" />
          {shipped.length === 0 ? (
            <EmptyState title="Nothing yet" hint="Log a finished piece of work on the Code page." />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {shipped.map((s) => (
                <li key={s.id} className="flex items-baseline justify-between gap-3">
                  <span className="text-[0.95rem]">{s.title}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{format(fromKey(s.date), "MMM d")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-6 sm:p-7">
          <SectionHead title="Completed tasks" lead="The last 30 days" />
          {data.done.length === 0 ? (
            <EmptyState title="Nothing checked off yet" hint="Finished tasks gather here." />
          ) : (
            <ul className="grid gap-x-6 md:grid-cols-2">
              {data.done.map((t) => (
                <li key={t.id} className="flex items-center gap-3 border-b border-dashed border-line py-2.5 text-[0.95rem]">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[t.category].color }} aria-hidden />
                  <span className="flex-1 truncate">{t.title}</span>
                  <span className="text-xs text-ink-soft">{format(fromKey(t.date), "MMM d")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-6 sm:p-7">
          <SectionHead title="Past intentions" />
          {data.pastIntentions.length === 0 ? (
            <EmptyState title="None kept yet" hint="Set an intention on Today and it will be remembered here." />
          ) : (
            <ul className="flex flex-col gap-3">
              {data.pastIntentions.map(([d, t]) => (
                <li key={d}>
                  <p className="display text-lg italic leading-snug">{t}</p>
                  <p className="text-xs text-ink-soft">{format(fromKey(d), "EEEE, MMM d")}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
