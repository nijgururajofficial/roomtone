"use client";

import { BedDouble, Droplet, Footprints, Plus, Trash } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { MoodFace, MoodPicker } from "@/components/mood";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { AreaTrackers } from "@/components/trackers/area-trackers";
import { ReflectionDialog } from "@/components/reflection-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea } from "@/components/ui/field";
import { Chip } from "@/components/ui/pill";
import { SectionHead } from "@/components/ui/section";
import { WeekBars } from "@/components/week-bars";
import { lastNDays } from "@/lib/dates";
import { useToday, useTodayStats, useTrackerCtx } from "@/lib/hooks";
import { statsFor } from "@/lib/progress";
import { harmonyDays } from "@/lib/trackers/progress";
import { useRoomtone } from "@/lib/store";
import { cn, formatMinutes } from "@/lib/utils";

function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="grid h-11 w-14 shrink-0 cursor-pointer place-items-center"
    >
      <span className={cn("relative h-7 w-12 rounded-full transition-colors duration-300", checked ? "bg-[var(--life-chart)]" : "bg-well-strong")}>
        <motion.span
          className="absolute left-1 top-1 h-5 w-5 rounded-full bg-card-strong shadow-soft"
          initial={false}
          animate={{ x: checked ? 20 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      </span>
    </button>
  );
}

function Cup({ filled, onClick, label }: { filled: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={filled} className="grid h-14 w-11 cursor-pointer place-items-center rounded-2xl transition-transform hover:-translate-y-0.5">
      <svg width="30" height="40" viewBox="0 0 30 40" aria-hidden>
        <path d="M3 4 L27 4 L24 36 C 24 38 22 39 20 39 L10 39 C 8 39 6 38 6 36 Z" fill="var(--card-strong)" stroke="var(--line)" strokeWidth="1.5" />
        <motion.path
          d="M4.4 14 L25.6 14 L24 36 C 24 38 22 39 20 39 L10 39 C 8 39 6 38 6 36 Z"
          fill="var(--sky)"
          initial={false}
          animate={{ opacity: filled ? 0.9 : 0, scaleY: filled ? 1 : 0.2 }}
          style={{ originY: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 18 }}
        />
        <path d="M8 8 L9 30" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </button>
  );
}

const ReminderForm = z.object({ text: z.string().trim().min(1).max(100), when: z.string().trim().max(30) });
const ReviewForm = z.object({ good: z.string().trim().max(800), heavy: z.string().trim().max(800), next: z.string().trim().max(400) });

export default function LifePage() {
  const { stats, progress, goals } = useTodayStats();
  const ctx = useTrackerCtx();
  const trackers = useRoomtone((s) => s.trackers);
  const today = useToday();
  const logs = useRoomtone((s) => s.logs);
  const logActivity = useRoomtone((s) => s.logActivity);
  const removeLog = useRoomtone((s) => s.removeLog);
  const checkIn = useRoomtone((s) => s.checkIns.find((c) => c.date === today));
  const saveCheckIn = useRoomtone((s) => s.saveCheckIn);
  const reminders = useRoomtone((s) => s.reminders);
  const addReminder = useRoomtone((s) => s.addReminder);
  const toggleReminder = useRoomtone((s) => s.toggleReminder);
  const removeReminder = useRoomtone((s) => s.removeReminder);
  const addJournal = useRoomtone((s) => s.addJournal);

  const [sleep, setSleep] = useState(stats.sleep ?? goals.sleepHours);
  const [remText, setRemText] = useState("");
  const [remWhen, setRemWhen] = useState("");
  const [review, setReview] = useState({ good: "", heavy: "", next: "" });
  const [reviewSaved, setReviewSaved] = useState(false);

  const week = useMemo(() => {
    const days = lastNDays(7);
    const s = days.map((d) => statsFor(logs, d));
    const slept = s.filter((x) => x.sleep != null);
    return {
      days,
      sleep: s.map((x) => x.sleep ?? 0),
      practice: s.reduce((a, x) => a + x.guitarMin + x.singingMin, 0),
      code: s.reduce((a, x) => a + x.codeMin, 0),
      pages: s.reduce((a, x) => a + x.pages, 0),
      walks: s.filter((x) => x.walkMin > 0).length,
      avgSleep: slept.length ? slept.reduce((a, x) => a + (x.sleep ?? 0), 0) / slept.length : 0,
      harmonyDays: harmonyDays(ctx, trackers, days),
    };
  }, [logs, ctx, trackers]);

  const todayLogs = logs.filter((l) => l.date === today);
  const sleepLogs = todayLogs.filter((l) => l.type === "sleep");
  const waterLogs = todayLogs.filter((l) => l.type === "water");

  const logSleep = () => {
    sleepLogs.forEach((l) => removeLog(l.id));
    logActivity({ type: "sleep", value: sleep }, { silent: sleepLogs.length > 0 });
  };

  const tapCup = (i: number) => {
    if (i < stats.water) {
      const last = waterLogs[waterLogs.length - 1];
      if (last) removeLog(last.id);
    } else {
      logActivity({ type: "water", value: 1 });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Life" lead="Sleep, water, a walk, how you feel. The meadow's sky and flowers follow along." focus={PAGE_FOCUS.life}>
        <div className="flex flex-wrap gap-2">
          <Chip>{Math.round(progress.life * 100)}% of the little things</Chip>
        </div>
      </PageHeader>

      <AreaTrackers area="life" />

      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
        <Card tint="var(--code-tint)" className="flex flex-col p-6">
          <div className="flex items-center gap-2 text-code-ink">
            <BedDouble size={20} aria-hidden />
            <h2 className="display text-[1.5rem] text-ink">Sleep</h2>
          </div>
          <p className="mt-1 text-sm text-ink-soft">{stats.sleep != null ? `Logged ${stats.sleep} hours last night` : "How long did you sleep?"}</p>
          <div className="display mt-4 text-[2.6rem] leading-none tabular">
            {sleep}
            <span className="ml-1 font-sans text-base font-semibold text-ink-soft">hours</span>
          </div>
          <input
            type="range"
            min={3}
            max={11}
            step={0.5}
            value={sleep}
            onChange={(e) => setSleep(Number(e.target.value))}
            className="rt-range mt-4 w-full"
            style={{ ["--thumb" as string]: "var(--lavender)" }}
            aria-label="Hours slept"
          />
          <Button variant="solid" size="sm" className="mt-4 self-start" onClick={logSleep}>
            {stats.sleep != null ? "Update sleep" : "Log sleep"}
          </Button>
        </Card>

        <Card tint="var(--sky)" className="flex flex-col p-6" style={{ backgroundImage: "linear-gradient(165deg, color-mix(in oklab, var(--sky) 30%, transparent), transparent 70%)" }}>
          <div className="flex items-center gap-2 text-code-ink">
            <Droplet size={20} aria-hidden />
            <h2 className="display text-[1.5rem] text-ink">Water</h2>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            {Math.min(stats.water, goals.water)} of {goals.water} glasses. Tea counts.
          </p>
          <div className="mt-4 flex flex-wrap gap-0.5">
            {Array.from({ length: goals.water }, (_, i) => (
              <Cup key={i} filled={i < stats.water} onClick={() => tapCup(i)} label={i < stats.water ? `Glass ${i + 1}, tap to undo` : `Add glass ${i + 1}`} />
            ))}
          </div>
          {stats.water > goals.water && <p className="mt-2 text-xs text-ink-soft">Plus {stats.water - goals.water} extra. Well watered.</p>}
        </Card>

        <Card tint="var(--reading-tint)" className="flex flex-col p-6">
          <div className="flex items-center gap-2 text-reading-ink">
            <Footprints size={20} aria-hidden />
            <h2 className="display text-[1.5rem] text-ink">Walk</h2>
          </div>
          <p className="mt-1 text-sm text-ink-soft">Sunlight for the meadow, and for you.</p>
          <div className="display mt-4 text-[2.6rem] leading-none tabular">
            {stats.walkMin}
            <span className="ml-1 font-sans text-base font-semibold text-ink-soft">min</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-well-strong" role="progressbar" aria-valuenow={stats.walkMin} aria-valuemin={0} aria-valuemax={goals.walkMin} aria-label="Walk minutes toward goal">
            <motion.div className="h-full w-full rounded-full bg-[var(--reading-chart)]" initial={false} animate={{ x: `${Math.min(0, (stats.walkMin / goals.walkMin) * 100 - 100)}%` }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <div className="mt-4 flex gap-2">
            {[10, 20, 30].map((m) => (
              <Button key={m} size="sm" variant="tint" tint={{ bg: "var(--card-strong)", ink: "var(--reading-ink)" }} onClick={() => logActivity({ type: "walk", minutes: m })}>
                +{m}
              </Button>
            ))}
          </div>
        </Card>

        <Card tint="var(--life-tint)" className="flex flex-col p-6">
          <h2 className="display text-[1.5rem]">Mood and energy</h2>
          <p className="mt-1 text-sm text-ink-soft">{checkIn ? `Energy ${checkIn.energy} of 5 today` : "No right answer. Just notice."}</p>
          <div className="mt-4">
            <MoodPicker value={checkIn?.mood} onChange={(m) => saveCheckIn({ mood: m })} />
          </div>
          <ReflectionDialog>
            <Button variant="ghost" size="sm" className="mt-3 self-start">
              {checkIn?.mood ? <MoodFace mood={checkIn.mood} size={18} /> : null}
              Full evening reflection
            </Button>
          </ReflectionDialog>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card className="p-6 sm:p-7">
          <SectionHead title="Sleep, this week" lead={`Averaging ${week.avgSleep.toFixed(1)} hours`} />
          <WeekBars days={week.days} values={week.sleep} color="var(--code-chart)" goal={goals.sleepHours} format={(v) => (v ? `${v} h` : "not logged")} title="Hours slept per night" />
        </Card>
        <Card className="p-6 sm:p-7">
          <SectionHead title="Weekly review" lead="A look back, without a scoreboard" />
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ["Practice", formatMinutes(week.practice)],
              ["Deep work", formatMinutes(week.code)],
              ["Pages", `${week.pages}`],
              ["Walks", `${week.walks} days`],
              ["Sleep", `${week.avgSleep.toFixed(1)} h avg`],
              ["Harmony days", `${week.harmonyDays}`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-[18px] bg-well px-4 py-3">
                <dt className="text-xs text-ink-soft">{k}</dt>
                <dd className="display mt-0.5 text-xl">{v}</dd>
              </div>
            ))}
          </dl>
          {reviewSaved ? (
            <p className="mt-5 rounded-[18px] bg-reading-tint px-4 py-3 text-sm text-reading-ink" role="status">
              Saved to your journal.
            </p>
          ) : (
            <form
              className="mt-5 flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = ReviewForm.safeParse(review);
                if (!parsed.success) return;
                const parts = [
                  parsed.data.good && `What felt good: ${parsed.data.good}`,
                  parsed.data.heavy && `What felt heavy: ${parsed.data.heavy}`,
                  parsed.data.next && `One thing for next week: ${parsed.data.next}`,
                ].filter(Boolean);
                if (!parts.length) return;
                addJournal(`Weekly review\n${parts.join("\n")}`);
                setReview({ good: "", heavy: "", next: "" });
                setReviewSaved(true);
              }}
            >
              <Textarea value={review.good} onChange={(e) => setReview({ ...review, good: e.target.value })} placeholder="What felt good this week?" className="min-h-16" aria-label="What felt good this week?" />
              <Textarea value={review.heavy} onChange={(e) => setReview({ ...review, heavy: e.target.value })} placeholder="What felt heavy?" className="min-h-16" aria-label="What felt heavy?" />
              <Input value={review.next} onChange={(e) => setReview({ ...review, next: e.target.value })} placeholder="One gentle thing for next week" aria-label="One gentle thing for next week" />
              <Button type="submit" variant="solid" size="sm" className="self-end" disabled={!review.good.trim() && !review.heavy.trim() && !review.next.trim()}>
                Save review to journal
              </Button>
            </form>
          )}
        </Card>
      </div>

      <Card className="p-6 sm:p-7">
        <SectionHead title="Gentle reminders" lead="Nudges you chose for yourself. Turn any off without guilt." />
        {reminders.length === 0 ? (
          <EmptyState title="No reminders" hint="Add one small nudge, like stretching before practice." />
        ) : (
          <ul className="grid gap-x-6 md:grid-cols-2">
            {reminders.map((r) => (
              <li key={r.id} className="group flex items-center gap-3 border-b border-dashed border-line py-1">
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate", !r.enabled && "text-ink-faint")}>{r.text}</p>
                  {r.when && <p className="text-xs text-ink-soft">{r.when}</p>}
                </div>
                <Switch checked={r.enabled} onChange={() => toggleReminder(r.id)} label={`${r.text} reminder`} />
                <button
                  type="button"
                  onClick={() => removeReminder(r.id)}
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-faint opacity-60 hover:bg-well hover:text-ink group-hover:opacity-100"
                  aria-label={`Remove ${r.text}`}
                >
                  <Trash size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = ReminderForm.safeParse({ text: remText, when: remWhen });
            if (!parsed.success) return;
            addReminder(parsed.data.text, parsed.data.when || undefined);
            setRemText("");
            setRemWhen("");
          }}
        >
          <Input value={remText} onChange={(e) => setRemText(e.target.value)} placeholder="A small nudge" aria-label="Reminder" className="flex-1" />
          <Input value={remWhen} onChange={(e) => setRemWhen(e.target.value)} placeholder="When, e.g. after dinner" aria-label="When" className="sm:w-56" />
          <Button type="submit" variant="soft" disabled={!remText.trim()}>
            <Plus size={16} /> Add
          </Button>
        </form>
      </Card>
    </div>
  );
}
