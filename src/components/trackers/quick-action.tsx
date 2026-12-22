"use client";

import { Check, Pause, Play, Plus, Square } from "lucide-react";
import { Popover } from "radix-ui";
import { useState, type FormEvent, type ReactNode } from "react";
import { formatClock } from "@/components/shell/timer-chip";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { useTimerElapsed } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { amount, SCALE_WORDS } from "@/lib/trackers/describe";
import { templateFor } from "@/lib/trackers/library";
import { TINTS } from "@/lib/trackers/meta";
import type { TrackerDay } from "@/lib/trackers/progress";
import type { Tracker } from "@/lib/types";
import { cn } from "@/lib/utils";

const PILL =
  "relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-[0.8rem] font-semibold text-[#4b2e4f] transition-[transform,filter] duration-300 ease-[var(--ease-gentle)] hover:brightness-[0.97] active:scale-[0.96] disabled:cursor-default disabled:opacity-45";

type Props = { tracker: Tracker; day: TrackerDay; /** Hide the words on narrow cards. */ compact?: boolean };

/** The one tap that logs a tracker from its card: done, +1, start, or a small form. */
export function QuickAction({ tracker: t, day, compact }: Props) {
  const link = templateFor(t)?.link;
  if (t.type === "timer") return <TimerAction tracker={t} compact={compact} />;
  if (link) return <LinkedAction tracker={t} compact={compact} />;
  switch (t.type) {
    case "check":
      return <CheckAction tracker={t} day={day} compact={compact} />;
    case "counter":
    case "progress":
      return <StepAction tracker={t} compact={compact} />;
    case "number":
      return <NumberAction tracker={t} day={day} compact={compact} />;
    case "scale":
      return <ScaleAction tracker={t} day={day} compact={compact} />;
    case "list":
    case "note":
      return <TextAction tracker={t} compact={compact} />;
  }
}

function Label({ children, compact }: { children: ReactNode; compact?: boolean }) {
  return <span className={cn(compact && "max-sm:sr-only")}>{children}</span>;
}

const pillStyle = (t: Tracker) => ({ background: TINTS[t.tint].color });

function CheckAction({ tracker: t, day, compact }: Props) {
  const toggle = useRoomtone((s) => s.toggleCheck);
  const done = day.touched;
  return (
    <button
      type="button"
      aria-pressed={done}
      aria-label={done ? `${t.name}: done today. Undo` : `Mark ${t.name} done`}
      onClick={() => toggle(t.id)}
      className={cn(PILL, done && "bg-card-strong! text-ink!")}
      style={pillStyle(t)}
    >
      <Check size={15} strokeWidth={done ? 2.6 : 2} aria-hidden />
      <Label compact={compact}>{done ? "Done" : "Done?"}</Label>
    </button>
  );
}

function stepOf(t: Tracker) {
  return t.step ?? 1;
}

function StepAction({ tracker: t, compact }: { tracker: Tracker; compact?: boolean }) {
  const logEntry = useRoomtone((s) => s.logEntry);
  const step = stepOf(t);
  return (
    <button type="button" aria-label={`Add ${amount(t, step)} to ${t.name}`} onClick={() => logEntry(t.id, { value: step })} className={PILL} style={pillStyle(t)}>
      <Plus size={15} strokeWidth={2.2} aria-hidden />
      <Label compact={compact}>{amount(t, step)}</Label>
    </button>
  );
}

/** Trackers that count what other pages already log: pages read, walks, things shipped. */
function LinkedAction({ tracker: t, compact }: { tracker: Tracker; compact?: boolean }) {
  const logActivity = useRoomtone((s) => s.logActivity);
  const readPages = useRoomtone((s) => s.readPages);
  const reading = useRoomtone((s) => s.books.find((b) => b.status === "reading"));
  const ship = useRoomtone((s) => s.ship);
  const link = templateFor(t)!.link!;
  const step = stepOf(t);

  if (link.types.includes("ship")) {
    return (
      <FormPopover tracker={t} compact={compact} label="Shipped" icon={<Plus size={15} strokeWidth={2.2} aria-hidden />} title="What did you ship?">
        {(close) => (
          <TextForm
            placeholder="Fixed the login bug"
            submit="Ship it"
            onSubmit={(text) => {
              ship(text);
              close();
            }}
          />
        )}
      </FormPopover>
    );
  }
  const add = () => {
    if (link.types.includes("reading")) {
      if (reading) readPages(reading.id, step);
      else logActivity({ type: "reading", value: step });
    } else if (link.types.includes("walk")) {
      logActivity({ type: "walk", minutes: step });
    }
  };
  return (
    <button type="button" aria-label={`Add ${amount(t, step)} to ${t.name}`} onClick={add} className={PILL} style={pillStyle(t)}>
      <Plus size={15} strokeWidth={2.2} aria-hidden />
      <Label compact={compact}>{amount(t, step)}</Label>
    </button>
  );
}

function TimerAction({ tracker: t, compact }: { tracker: Tracker; compact?: boolean }) {
  const timer = useRoomtone((s) => s.timer);
  const startTimer = useRoomtone((s) => s.startTimer);
  const startTrackerTimer = useRoomtone((s) => s.startTrackerTimer);
  const pause = useRoomtone((s) => s.pauseTimer);
  const resume = useRoomtone((s) => s.resumeTimer);
  const stop = useRoomtone((s) => s.stopTimer);
  const elapsed = useTimerElapsed();
  const kind = templateFor(t)?.link?.timer;
  const mine = !!timer && (kind ? timer.kind === kind : timer.kind === "tracker" && timer.trackerId === t.id);

  if (mine) {
    const running = !!timer.startedAt;
    return (
      <span className="relative flex items-center gap-1 rounded-full py-0.5 pl-3 pr-0.5" style={pillStyle(t)}>
        <span className="font-mono text-[0.8rem] tabular text-[#4b2e4f]" role="timer" aria-label={`${t.name} timer, ${formatClock(elapsed)}`}>
          {formatClock(elapsed)}
        </span>
        <button
          type="button"
          onClick={running ? pause : resume}
          aria-label={running ? "Pause timer" : "Resume timer"}
          className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[#4b2e4f] hover:bg-white/40"
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <button
          type="button"
          onClick={() => stop(true)}
          aria-label="Stop and save"
          className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-[#4b2e4f] hover:bg-white/40"
        >
          <Square size={12} />
        </button>
      </span>
    );
  }
  const busy = !!timer;
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={busy ? `Start ${t.name}. Another timer is running` : `Start ${t.name} timer`}
      title={busy ? "Another timer is running" : undefined}
      onClick={() => (kind ? startTimer(kind) : startTrackerTimer(t.id))}
      className={PILL}
      style={pillStyle(t)}
    >
      <Play size={14} aria-hidden />
      <Label compact={compact}>Start</Label>
    </button>
  );
}

function NumberAction({ tracker: t, day, compact }: Props) {
  const logEntry = useRoomtone((s) => s.logEntry);
  const replace = t.combine !== "sum" && day.items.length > 0;
  return (
    <FormPopover tracker={t} compact={compact} label={replace ? "Update" : "Log"} icon={<Plus size={15} strokeWidth={2.2} aria-hidden />} title={t.name}>
      {(close) => (
        <NumberForm
          unit={t.unit}
          initial={t.combine === "sum" ? undefined : day.last?.value}
          submit={t.combine === "sum" ? "Add" : "Save"}
          onSubmit={(value) => {
            logEntry(t.id, { value });
            close();
          }}
        />
      )}
    </FormPopover>
  );
}

function ScaleAction({ tracker: t, day, compact }: Props) {
  const logEntry = useRoomtone((s) => s.logEntry);
  const current = day.touched ? day.last?.value : undefined;
  return (
    <FormPopover tracker={t} compact={compact} label={current ? `${current} of 5` : "Rate"} title={`${t.name} today`}>
      {(close) => (
        <div role="group" aria-label={`Rate ${t.name} from 1 to 5`} className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={current === n}
              onClick={() => {
                logEntry(t.id, { value: n });
                close();
              }}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-0.5 rounded-2xl py-2 text-[#4b2e4f] transition-transform active:scale-95",
                current === n ? "ring-2 ring-[var(--focus)]" : "",
              )}
              style={{ background: `color-mix(in oklab, ${TINTS[t.tint].color} ${30 + n * 14}%, white)` }}
            >
              <span className="display text-xl leading-none">{n}</span>
              <span className="text-[0.62rem] font-semibold">{SCALE_WORDS[n]}</span>
            </button>
          ))}
        </div>
      )}
    </FormPopover>
  );
}

function TextAction({ tracker: t, compact }: { tracker: Tracker; compact?: boolean }) {
  const logEntry = useRoomtone((s) => s.logEntry);
  const note = t.type === "note";
  return (
    <FormPopover tracker={t} compact={compact} label={note ? "Write" : "Add"} icon={<Plus size={15} strokeWidth={2.2} aria-hidden />} title={t.name}>
      {(close) => (
        <TextForm
          multiline={note}
          placeholder={note ? "A line about today" : "Add an item"}
          submit={note ? "Save" : "Add"}
          onSubmit={(text) => {
            logEntry(t.id, { text, value: 1 });
            close();
          }}
        />
      )}
    </FormPopover>
  );
}

/* ------------------------------------------------------------------ */
/* Small forms, shared with the tracker page                            */
/* ------------------------------------------------------------------ */

function FormPopover({
  tracker: t,
  label,
  icon,
  title,
  compact,
  children,
}: {
  tracker: Tracker;
  label: string;
  icon?: ReactNode;
  title: string;
  compact?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={`${label}: ${t.name}`} className={PILL} style={pillStyle(t)}>
        {icon}
        <Label compact={compact && !!icon}>{label}</Label>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="card z-[60] w-[min(18rem,calc(100vw-24px))] bg-card-strong p-4"
        >
          <p className="mb-3 text-sm font-semibold">{title}</p>
          {children(() => setOpen(false))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function NumberForm({
  unit,
  initial,
  submit,
  onSubmit,
}: {
  unit?: string;
  initial?: number;
  submit: string;
  onSubmit: (value: number) => void;
}) {
  const [value, setValue] = useState(initial === undefined ? "" : String(initial));
  const n = Number(value);
  const ok = value.trim() !== "" && Number.isFinite(n) && n >= 0;
  const go = (e: FormEvent) => {
    e.preventDefault();
    if (ok) onSubmit(n);
  };
  return (
    <form onSubmit={go} className="flex items-center gap-2">
      <div className="relative flex-1">
        <Input
          autoFocus
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label={unit ? `Amount in ${unit}` : "Amount"}
          className={cn(unit && "pr-16")}
        />
        {unit && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-soft">{unit}</span>}
      </div>
      <Button type="submit" size="sm" variant="solid" disabled={!ok}>
        {submit}
      </Button>
    </form>
  );
}

export function TextForm({
  placeholder,
  submit,
  multiline,
  onSubmit,
}: {
  placeholder: string;
  submit: string;
  multiline?: boolean;
  onSubmit: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const ok = text.trim().length > 0;
  const go = (e: FormEvent) => {
    e.preventDefault();
    if (ok) {
      onSubmit(text.trim());
      setText("");
    }
  };
  return (
    <form onSubmit={go} className={cn("flex gap-2", multiline ? "flex-col" : "items-center")}>
      {multiline ? (
        <Textarea autoFocus rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      ) : (
        <Input autoFocus maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="flex-1" />
      )}
      <Button type="submit" size="sm" variant="solid" disabled={!ok} className={cn(multiline && "self-end")}>
        {submit}
      </Button>
    </form>
  );
}
