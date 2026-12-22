"use client";

import { format } from "date-fns";
import { Check, Pencil, Plus, Rocket, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { AreaTrackers } from "@/components/trackers/area-trackers";
import { PracticeTimer } from "@/components/practice-timer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle } from "@/components/ui/check";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Chip } from "@/components/ui/pill";
import { SectionHead } from "@/components/ui/section";
import { WeekBars } from "@/components/week-bars";
import { fromKey, lastNDays } from "@/lib/dates";
import { useToday, useTodayStats } from "@/lib/hooks";
import { statsFor } from "@/lib/progress";
import { SHUTDOWN_STEPS } from "@/lib/seed";
import { useRoomtone } from "@/lib/store";
import { formatMinutes } from "@/lib/utils";

const EMPTY: string[] = [];

const Text = z.string().trim().min(1).max(120);

function ProjectCard() {
  const projects = useRoomtone((s) => s.projects);
  const updateProject = useRoomtone((s) => s.updateProject);
  const addProject = useRoomtone((s) => s.addProject);
  const ship = useRoomtone((s) => s.ship);
  const active = projects.filter((p) => p.status === "active");
  const [selected, setSelected] = useState(active[0]?.id ?? "");
  const project = projects.find((p) => p.id === selected) ?? active[0];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [newName, setNewName] = useState("");

  if (!project) {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = Text.safeParse(newName);
          if (!parsed.success) return;
          addProject(parsed.data, "Write the very first step");
          setNewName("");
        }}
      >
        <EmptyState title="No project in focus" hint="Name one thing you're building. Small is good." />
        <div className="flex gap-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Project name" aria-label="Project name" />
          <Button type="submit" variant="solid">
            Add
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-ink-soft">Current project</p>
          <h3 className="display truncate text-[2.2rem] leading-tight">{project.name}</h3>
        </div>
        {active.length > 1 && (
          <Select value={project.id} onChange={(e) => setSelected(e.target.value)} className="h-10 w-44 text-sm" aria-label="Switch project">
            {active.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}
      </div>

      <div className="mt-5 rounded-[22px] bg-card-strong p-5 shadow-[inset_0_1px_0_var(--card-edge)]">
        <p className="text-sm font-semibold text-code-ink">Next smallest task</p>
        {editing ? (
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Text.safeParse(draft);
              if (!parsed.success) return;
              updateProject(project.id, { nextAction: parsed.data });
              setEditing(false);
            }}
          >
            <Input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Next smallest task" />
            <Button type="submit" variant="solid" size="icon" aria-label="Save next task">
              <Check size={17} />
            </Button>
          </form>
        ) : (
          <div className="mt-1 flex items-start justify-between gap-3">
            <p className="display text-xl leading-snug">{project.nextAction || "Decide the next small step"}</p>
            <button
              type="button"
              onClick={() => {
                setDraft(project.nextAction);
                setEditing(true);
              }}
              className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-faint hover:bg-well hover:text-ink"
              aria-label="Edit next task"
            >
              <Pencil size={15} />
            </button>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="tint"
            tint={{ bg: "var(--code-tint)", ink: "var(--code-ink)" }}
            onClick={() => {
              if (project.nextAction) ship(project.nextAction, project.id);
              updateProject(project.id, { nextAction: "" });
              setDraft("");
              setEditing(true);
            }}
            disabled={!project.nextAction}
          >
            <Rocket size={14} /> Done, ship it
          </Button>
          <Button size="sm" variant="ghost" onClick={() => updateProject(project.id, { status: "paused" })}>
            Pause project
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function CodePage() {
  const { stats } = useTodayStats();
  const today = useToday();
  const logs = useRoomtone((s) => s.logs);
  const goals = useRoomtone((s) => s.settings.goals);
  const shipped = useRoomtone((s) => s.shipped);
  const projects = useRoomtone((s) => s.projects);
  const learning = useRoomtone((s) => s.learning);
  const addLearning = useRoomtone((s) => s.addLearning);
  const toggleLearning = useRoomtone((s) => s.toggleLearning);
  const removeLearning = useRoomtone((s) => s.removeLearning);
  const updateProject = useRoomtone((s) => s.updateProject);
  const ship = useRoomtone((s) => s.ship);
  const shutdownDone = useRoomtone((s) => s.shutdownDone[today]) ?? EMPTY;
  const toggleShutdown = useRoomtone((s) => s.toggleShutdown);
  const [learn, setLearn] = useState("");
  const [shipTitle, setShipTitle] = useState("");

  const week = useMemo(() => {
    const days = lastNDays(7);
    return { days, values: days.map((d) => statsFor(logs, d).codeMin) };
  }, [logs]);
  const weekTotal = week.values.reduce((a, b) => a + b, 0);
  const paused = projects.filter((p) => p.status === "paused");
  const shutdownComplete = shutdownDone.length === SHUTDOWN_STEPS.length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Code" lead="A little desk under the string lights. Deep work turns the laptop on and calls the fireflies." focus={PAGE_FOCUS.code}>
        <div className="flex flex-wrap gap-2">
          <Chip>{formatMinutes(stats.codeMin)} deep work today</Chip>
          <Chip>{formatMinutes(weekTotal)} this week</Chip>
        </div>
      </PageHeader>

      <AreaTrackers area="code" />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card tint="var(--code-tint)" className="p-6 sm:p-7">
          <SectionHead title="Deep work" lead="One task, one timer, notifications somewhere else." />
          <PracticeTimer kinds={["coding"]} labelPlaceholder="What are you working on?" />
        </Card>
        <Card tint="var(--reading-tint)" className="p-6 sm:p-7">
          <ProjectCard />
          {paused.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold text-ink-soft">Resting projects</p>
              <div className="flex flex-wrap gap-2">
                {paused.map((p) => (
                  <Button key={p.id} size="sm" variant="soft" onClick={() => updateProject(p.id, { status: "active" })}>
                    Resume {p.name}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="p-6 sm:p-7">
          <SectionHead title="Focus rhythm" lead="Deep work minutes, last seven days" />
          <WeekBars days={week.days} values={week.values} color="var(--code-chart)" goal={goals.codeMin} format={(v) => formatMinutes(v)} title="Deep work minutes per day" />
        </Card>
        <Card className="p-6 sm:p-7" tint={shutdownComplete ? "var(--reading-tint)" : undefined}>
          <SectionHead title="Shutdown ritual" lead={shutdownComplete ? "Laptop closed. The desk can rest now." : "Close the day so it doesn't follow you to bed"} />
          <ul>
            {SHUTDOWN_STEPS.map((step) => {
              const done = shutdownDone.includes(step.id);
              return (
                <li key={step.id} className="flex items-center gap-1 border-b border-dashed border-line last:border-0">
                  <CheckCircle checked={done} onToggle={() => toggleShutdown(step.id)} label={step.label} color="var(--code)" className="-ml-2" />
                  <span className={done ? "text-ink-faint line-through" : ""}>{step.label}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 sm:p-7">
          <SectionHead title="Shipped" lead="Proof that small steps add up" />
          <form
            className="mb-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Text.safeParse(shipTitle);
              if (!parsed.success) return;
              ship(parsed.data);
              setShipTitle("");
            }}
          >
            <Input value={shipTitle} onChange={(e) => setShipTitle(e.target.value)} placeholder="Something you finished" aria-label="Something you shipped" />
            <Button type="submit" variant="solid" size="icon" aria-label="Log shipped" disabled={!shipTitle.trim()}>
              <Rocket size={16} />
            </Button>
          </form>
          {shipped.length === 0 ? (
            <EmptyState title="Nothing shipped yet" hint="A merged fix counts. So does a deleted feature." />
          ) : (
            <ol className="relative ml-2 border-l border-dashed border-line">
              <AnimatePresence initial={false}>
                {shipped.slice(0, 8).map((s) => (
                  <motion.li key={s.id} layout initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="relative pb-4 pl-5 last:pb-0">
                    <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-code" aria-hidden />
                    <p className="text-[0.95rem]">{s.title}</p>
                    <p className="text-xs text-ink-soft">
                      {format(fromKey(s.date), "EEE, MMM d")}
                      {s.projectId && projects.find((p) => p.id === s.projectId) ? ` · ${projects.find((p) => p.id === s.projectId)!.name}` : ""}
                    </p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          )}
        </Card>
        <Card className="p-6 sm:p-7">
          <SectionHead title="Learning queue" lead="Curiosities for slower days" />
          <ul>
            <AnimatePresence initial={false}>
              {learning.map((l) => (
                <motion.li key={l.id} layout exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }} className="group flex items-center gap-1 border-b border-dashed border-line last:border-0">
                  <CheckCircle checked={l.done} onToggle={() => toggleLearning(l.id)} label={l.title} color="var(--sage)" className="-ml-2" />
                  <span className={`flex-1 ${l.done ? "text-ink-faint line-through" : ""}`}>{l.title}</span>
                  <button
                    type="button"
                    onClick={() => removeLearning(l.id)}
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-faint opacity-60 hover:bg-well hover:text-ink group-hover:opacity-100"
                    aria-label={`Remove ${l.title}`}
                  >
                    <Trash size={15} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Text.safeParse(learn);
              if (!parsed.success) return;
              addLearning(parsed.data);
              setLearn("");
            }}
          >
            <Input value={learn} onChange={(e) => setLearn(e.target.value)} placeholder="Something to learn" aria-label="Something to learn" />
            <Button type="submit" variant="soft" size="icon" aria-label="Add to learning queue" disabled={!learn.trim()}>
              <Plus size={17} />
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
