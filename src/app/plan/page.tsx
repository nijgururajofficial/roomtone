"use client";

import { format } from "date-fns";
import { AnimatePresence } from "motion/react";
import { Check, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { AddTaskForm, TaskRow } from "@/components/tasks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Chip } from "@/components/ui/pill";
import { SectionHead } from "@/components/ui/section";
import { CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { daysAgo, daysAhead, fromKey } from "@/lib/dates";
import { useToday } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { formatMinutes } from "@/lib/utils";

function IntentionInline({ date }: { date: string }) {
  const current = useRoomtone((s) => s.intentions[date] ?? "");
  const setIntention = useRoomtone((s) => s.setIntention);
  const [value, setValue] = useState(current);
  const dirty = value.trim() !== current;
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        setIntention(value.trim().slice(0, 120));
      }}
    >
      <div className="relative flex-1">
        <Sparkles size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="One line the day is about" aria-label="Today's intention" className="pl-11" />
      </div>
      <Button type="submit" variant={dirty ? "solid" : "soft"} disabled={!dirty} aria-label="Save intention">
        <Check size={16} /> Save
      </Button>
    </form>
  );
}

export default function PlanPage() {
  const today = useToday();
  const tomorrow = daysAhead(1, fromKey(today));
  const tasks = useRoomtone((s) => s.tasks);

  const { todayTasks, tomorrowTasks, recent, minutesPlanned } = useMemo(() => {
    const todayTasks = tasks.filter((t) => (t.done ? t.date === today : t.date <= today));
    const weekAgo = daysAgo(7, fromKey(today));
    return {
      todayTasks,
      tomorrowTasks: tasks.filter((t) => t.date === tomorrow),
      recent: tasks.filter((t) => t.done && t.date < today && t.date >= weekAgo).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0)),
      minutesPlanned: todayTasks.filter((t) => !t.done).reduce((a, t) => a + t.minutes, 0),
    };
  }, [tasks, today, tomorrow]);

  const byCategory = CATEGORIES.map((c) => ({ c, n: todayTasks.filter((t) => t.category === c && !t.done).length })).filter((x) => x.n);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Plan" lead="A short list, sized for a real evening. Unfinished things carry over quietly." focus={PAGE_FOCUS.plan}>
        <div className="flex flex-wrap gap-2">
          <Chip>{formatMinutes(minutesPlanned)} planned</Chip>
          {byCategory.map(({ c, n }) => (
            <Chip key={c} style={{ background: CATEGORY_META[c].tint, color: CATEGORY_META[c].ink }}>
              {CATEGORY_META[c].label} · {n}
            </Chip>
          ))}
        </div>
      </PageHeader>

      <Card className="p-6 sm:p-7">
        <SectionHead title="Intention" lead="What would make today feel complete?" />
        <IntentionInline key={today} date={today} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 sm:p-7">
          <SectionHead title="Today" lead={format(fromKey(today), "EEEE, MMMM d")} />
          <ul>
            <AnimatePresence initial={false}>
              {todayTasks.map((t) => (
                <TaskRow key={t.id} task={t} removable note={!t.done && t.date < today ? `Carried from ${format(fromKey(t.date), "EEEE")}` : undefined} />
              ))}
            </AnimatePresence>
          </ul>
          {todayTasks.length === 0 && <EmptyState title="A clear day" hint="Add one small thing, or let today be open." />}
          <div className="mt-4 border-t border-dashed border-line pt-4">
            <AddTaskForm />
          </div>
        </Card>
        <Card className="p-6 sm:p-7">
          <SectionHead title="Tomorrow" lead={format(fromKey(tomorrow), "EEEE, MMMM d")} />
          <ul>
            <AnimatePresence initial={false}>
              {tomorrowTasks.map((t) => (
                <TaskRow key={t.id} task={t} removable />
              ))}
            </AnimatePresence>
          </ul>
          {tomorrowTasks.length === 0 && <EmptyState title="Nothing yet" hint="Jot one thing down so tomorrow starts easy." />}
          <div className="mt-4 border-t border-dashed border-line pt-4">
            <AddTaskForm date={tomorrow} defaultCategory="code" />
          </div>
        </Card>
      </div>

      {recent.length > 0 && (
        <Card className="p-6 sm:p-7">
          <SectionHead title="Done this week" lead="Small things, finished" />
          <ul className="grid gap-x-6 md:grid-cols-2">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 border-b border-dashed border-line py-2.5 text-[0.95rem]">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORY_META[t.category].color }} aria-hidden />
                <span className="flex-1 truncate">{t.title}</span>
                <span className="text-xs text-ink-soft">{format(fromKey(t.date), "EEE")}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
