"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { format } from "date-fns";
import { Archive, ArrowLeft, ArrowRight, Pause, Pencil, Play, RotateCcw, Trash } from "lucide-react";
import { useMemo, useState } from "react";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { ArchiveDialog, keptLine, useTrackerHistory } from "@/components/trackers/lifecycle";
import { NumberForm, QuickAction } from "@/components/trackers/quick-action";
import { TrackerBadge } from "@/components/trackers/tracker-badge";
import { TrackerBuilder } from "@/components/trackers/tracker-builder";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SectionHead } from "@/components/ui/section";
import { fromKey, lastNDays } from "@/lib/dates";
import { useHydrated, useToday, useTrackerCtx } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { amount, daySummary, frequencyLabel, ringText, SCALE_WORDS } from "@/lib/trackers/describe";
import { templateFor } from "@/lib/trackers/library";
import { AREAS, EFFECTS, TINTS, TYPES } from "@/lib/trackers/meta";
import { effectiveTrackers, streakOf, trackerDay } from "@/lib/trackers/progress";
import type { Area, Tracker, TrackerEntry } from "@/lib/types";
import { cn, plural } from "@/lib/utils";

const FOCUS_FOR: Record<Area, keyof typeof PAGE_FOCUS> = {
  music: "music",
  code: "code",
  reading: "reading",
  life: "life",
  health: "life",
  creative: "journal",
  custom: "trackers",
};

export default function TrackerPage() {
  const { id } = useParams<{ id: string }>();
  const hydrated = useHydrated();
  const trackers = useRoomtone((s) => s.trackers);
  const tracker = useMemo(() => effectiveTrackers(trackers).find((t) => t.id === decodeURIComponent(id)), [trackers, id]);

  if (!hydrated) return <div className="rt-skeleton h-[260px] rounded-[var(--radius-hero)]" aria-hidden />;
  if (!tracker || tracker.id.startsWith("core-")) {
    return (
      <Card className="p-8">
        <EmptyState
          title="This tracker isn't here"
          hint="It may have been made on another device that hasn't synced yet."
          action={
            <Button asChild variant="solid">
              <Link href="/trackers">See your trackers</Link>
            </Button>
          }
        />
      </Card>
    );
  }
  return <TrackerDetail tracker={tracker} />;
}

function TrackerDetail({ tracker: t }: { tracker: Tracker }) {
  const ctx = useTrackerCtx();
  const today = useToday();
  const pause = useRoomtone((s) => s.pauseTracker);
  const restore = useRoomtone((s) => s.restoreTracker);
  const history = useTrackerHistory(t);
  const [editing, setEditing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const tpl = templateFor(t);
  const tint = TINTS[t.tint];

  const data = useMemo(() => {
    const days = lastNDays(28);
    return {
      day: trackerDay(t, ctx, today),
      month: days.map((d) => ({ d, ...trackerDay(t, ctx, d) })),
      streak: streakOf(t, ctx, today),
      entries: ctx.entries.filter((e) => e.trackerId === t.id).sort((a, b) => b.createdAt - a.createdAt),
      logs: tpl?.link ? ctx.logs.filter((l) => tpl.link!.types.includes(l.type)).sort((a, b) => b.createdAt - a.createdAt) : [],
    };
  }, [t, ctx, today, tpl]);
  const { day } = data;
  const active = data.month.filter((x) => x.touched).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.name} lead={`${AREAS[t.area].label} · ${TYPES[t.type].label.toLowerCase()} · ${frequencyLabel(t).toLowerCase()}`} focus={PAGE_FOCUS[FOCUS_FOR[t.area]]}>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="glass" size="sm">
            <Link href="/trackers">
              <ArrowLeft size={15} /> Trackers
            </Link>
          </Button>
          <Button variant="glass" size="sm" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Edit
          </Button>
        </div>
      </PageHeader>

      {t.archived ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-ink-soft">Archived. It&apos;s off Today and out of Harmony. {keptLine(history)}</p>
          <Button variant="solid" size="sm" onClick={() => restore(t.id)}>
            <RotateCcw size={14} /> Restore
          </Button>
        </Card>
      ) : (
        t.paused && (
          <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-sm text-ink-soft">Paused. It&apos;s off Today and out of Harmony until you resume it. {keptLine(history)}</p>
            <Button variant="solid" size="sm" onClick={() => pause(t.id, false)}>
              <Play size={14} /> Resume
            </Button>
          </Card>
        )
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card
          as="section"
          aria-labelledby="today-title"
          className="flex flex-col gap-5 p-6 sm:p-7"
          style={{ backgroundImage: `linear-gradient(160deg, ${tint.tint}, transparent 70%)` }}
        >
          <div className="flex items-center gap-4">
            <TrackerBadge icon={t.icon} tint={t.tint} size={56} />
            <div className="min-w-0">
              <h2 id="today-title" className="display text-[2rem] leading-none">
                {t.frequency === "weekly" ? "This week" : "Today"}
              </h2>
              <p className="mt-1.5 text-sm text-ink-soft">{daySummary(t, day, today)}</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <ProgressRing value={day.progress} color={tint.color} size={120} stroke={9} label={`${Math.round(day.progress * 100)}% of the goal`}>
              <span className="display text-[1.6rem] tabular">{ringText(t, day)}</span>
            </ProgressRing>
            <dl className="grid flex-1 grid-cols-1 gap-3 text-sm">
              <div>
                <dt className="text-ink-soft">{t.frequency === "weekly" ? "Weeks in a row" : "In a row"}</dt>
                <dd className="display text-[1.6rem] leading-none tabular">{t.frequency === "weekly" ? plural(data.streak, "week") : plural(data.streak, "day")}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Last 4 weeks</dt>
                <dd className="display text-[1.6rem] leading-none tabular">{plural(active, "day")}</dd>
              </div>
            </dl>
          </div>
          {!t.archived && !t.paused && (
            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <QuickAction tracker={t} day={day} />
              {t.type === "timer" && !tpl?.link && <ManualMinutes tracker={t} />}
              {tpl?.link && (
                <Link href={tpl.link.href} className="ml-auto flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
                  Open its page <ArrowRight size={15} aria-hidden />
                </Link>
              )}
            </div>
          )}
          {t.reminder && <p className="text-xs text-ink-soft">Reminder shown on its card at {t.reminder}.</p>}
        </Card>

        <Card as="section" aria-labelledby="month-title" className="p-6 sm:p-7">
          <SectionHead id="month-title" title="Four weeks" lead={`${EFFECTS[t.effect].label} in the meadow each time you log it.`} />
          <ol className="mt-5 grid grid-cols-7 gap-2" aria-label="The last 28 days">
            {data.month.map((x) => {
              const label = `${format(fromKey(x.d), "EEE d MMM")}: ${!x.due && !x.touched ? "rest day" : `${Math.round(x.score * 100)}%`}`;
              return (
                <li key={x.d} className="flex flex-col items-center gap-1">
                  <span
                    className={cn("aspect-square w-full max-w-11 rounded-full", x.d === today && "ring-2 ring-ink ring-offset-2 ring-offset-[var(--card)]")}
                    style={{
                      background: x.score > 0 ? `color-mix(in oklab, ${tint.color} ${25 + x.score * 75}%, transparent)` : "var(--well-strong)",
                      opacity: !x.due && !x.touched ? 0.4 : 1,
                    }}
                    title={label}
                    aria-hidden
                  />
                  <span className="sr-only">{label}</span>
                  <span className="text-[0.65rem] text-ink-faint" aria-hidden>
                    {format(fromKey(x.d), "EEEEE")}
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>

      <Card as="section" aria-labelledby="history-title" className="p-6 sm:p-7">
        <SectionHead id="history-title" title="History" lead={tpl?.link ? "Logged here and on its page." : undefined} />
        {tpl?.link ? (
          <LinkedHistory tracker={t} logs={data.logs.slice(0, 30)} />
        ) : data.entries.length ? (
          <EntryHistory tracker={t} entries={data.entries.slice(0, 60)} />
        ) : (
          <p className="mt-4 text-sm text-ink-soft">Nothing logged yet. Your first entry will show up here.</p>
        )}
      </Card>

      {!t.archived && (
        <div className="flex flex-wrap justify-end gap-2">
          {!t.paused && (
            <Button variant="ghost" onClick={() => pause(t.id, true)}>
              <Pause size={15} /> Pause for now
            </Button>
          )}
          <Button variant="ghost" onClick={() => setArchiving(true)}>
            <Archive size={15} /> Archive…
          </Button>
        </div>
      )}

      <TrackerBuilder open={editing} onOpenChange={setEditing} editing={t} />
      <ArchiveDialog tracker={t} open={archiving} onOpenChange={setArchiving} />
    </div>
  );
}

function ManualMinutes({ tracker: t }: { tracker: Tracker }) {
  const logEntry = useRoomtone((s) => s.logEntry);
  return (
    <div className="min-w-[14rem] flex-1">
      <p className="mb-1.5 text-xs font-semibold text-ink-soft">Already did it?</p>
      <NumberForm unit="min" submit="Log it" onSubmit={(value) => logEntry(t.id, { value })} />
    </div>
  );
}

function entryText(t: Tracker, e: TrackerEntry) {
  if (e.text) return e.text;
  if (t.type === "check") return "Done";
  if (t.type === "scale" && e.value) return `${SCALE_WORDS[e.value]} · ${e.value} of 5`;
  if (e.value === undefined) return "Logged";
  return t.type === "counter" || t.type === "progress" ? `+${amount(t, e.value)}` : amount(t, e.value);
}

function EntryHistory({ tracker: t, entries }: { tracker: Tracker; entries: TrackerEntry[] }) {
  const removeEntry = useRoomtone((s) => s.removeEntry);
  const byDay = useMemo(() => {
    const map = new Map<string, TrackerEntry[]>();
    for (const e of entries) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return [...map];
  }, [entries]);
  return (
    <div className="mt-4 flex flex-col gap-5">
      {byDay.map(([date, list]) => (
        <section key={date} aria-label={format(fromKey(date), "EEEE d MMMM")}>
          <h3 className="mb-2 text-xs font-semibold text-ink-soft">{format(fromKey(date), "EEEE d MMMM")}</h3>
          <ul className="flex flex-col gap-1.5">
            {list.map((e) => (
              <li key={e.id} className="group flex items-center gap-3 rounded-[16px] bg-well px-4 py-2.5">
                <span className="min-w-0 flex-1 break-words text-sm">{entryText(t, e)}</span>
                {e.xp > 0 && <span className="text-xs text-ink-soft tabular">+{e.xp} XP</span>}
                <span className="text-xs text-ink-faint tabular">{format(e.createdAt, "HH:mm")}</span>
                <Button variant="ghost" size="icon-sm" onClick={() => removeEntry(e.id)} aria-label={`Delete “${entryText(t, e)}” from ${format(fromKey(date), "d MMMM")}`}>
                  <Trash size={14} />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function LinkedHistory({ tracker: t, logs }: { tracker: Tracker; logs: ReturnType<typeof useTrackerCtx>["logs"] }) {
  if (!logs.length) return <p className="mt-4 text-sm text-ink-soft">Nothing logged yet.</p>;
  return (
    <ul className="mt-4 flex flex-col gap-1.5">
      {logs.map((l) => (
        <li key={l.id} className="flex items-center gap-3 rounded-[16px] bg-well px-4 py-2.5 text-sm">
          <span className="w-28 shrink-0 text-xs text-ink-soft">{format(fromKey(l.date), "EEE d MMM")}</span>
          <span className="min-w-0 flex-1 truncate">
            {l.type === "ship" ? "Shipped something" : l.minutes ? amount({ type: "timer", unit: "min" }, l.minutes) : l.value ? amount(t, l.value) : "Logged"}
            {l.note ? ` · ${l.note}` : ""}
          </span>
          {l.xp > 0 && <span className="text-xs text-ink-soft tabular">+{l.xp} XP</span>}
        </li>
      ))}
    </ul>
  );
}
