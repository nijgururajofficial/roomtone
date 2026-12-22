"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { useRoomtone, type TrackerDraft } from "@/lib/store";
import { amount, frequencyLabel } from "@/lib/trackers/describe";
import { templateFor } from "@/lib/trackers/library";
import {
  AREA_ORDER,
  AREAS,
  EFFECT_ORDER,
  EFFECTS,
  ICON_KEYS,
  TINT_ORDER,
  TINTS,
  TRACKER_ICONS,
  TYPE_ORDER,
  TYPES,
  WEEKDAY_ORDER,
  WEEKDAYS,
} from "@/lib/trackers/meta";
import type { Area, Frequency, Tracker, TrackerType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChipFace, Choices, Toggle } from "./choices";
import { TrackerBadge } from "./tracker-badge";

type Form = Omit<TrackerDraft, "target" | "step"> & { target: string; step: string };

const BLANK: Form = {
  name: "",
  icon: "star",
  tint: "lavender",
  area: "custom",
  type: "check",
  target: "",
  unit: "",
  step: "",
  combine: "sum",
  under: false,
  frequency: "daily",
  days: [],
  reminder: undefined,
  onDashboard: true,
  xp: 20,
  effect: "sparkles",
};

function toForm(t: Tracker): Form {
  return {
    ...BLANK,
    ...t,
    target: t.target === undefined ? "" : String(t.target),
    step: t.step === undefined ? "" : String(t.step),
    unit: t.unit ?? "",
    combine: t.combine ?? "sum",
    under: t.under ?? false,
  };
}

/** What the target means for this type and frequency. */
function targetLabel(type: TrackerType, frequency: Frequency) {
  const per = frequency === "weekly" ? "a week" : "a day";
  switch (type) {
    case "check":
    case "scale":
    case "note":
      return "Days a week";
    case "timer":
      return `Minutes ${per}`;
    case "progress":
      return "Total to reach";
    case "list":
      return `Items ${per}`;
    case "number":
      return "Target";
    default:
      return `Goal ${per}`;
  }
}

const usesTarget = (type: TrackerType, frequency: Frequency) =>
  type === "check" || type === "scale" || type === "note" ? frequency === "weekly" : true;
const usesUnit = (type: TrackerType) => type === "counter" || type === "number" || type === "progress";
const usesStep = (type: TrackerType) => type === "counter" || type === "progress";

/**
 * Build a tracker from scratch, or change one. Trackers linked to an existing
 * page keep their type and goal, which come from that page and Settings.
 */
export function TrackerBuilder({
  open,
  onOpenChange,
  editing,
  initialName,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: Tracker;
  /** Prefill the name, e.g. from a search that found nothing. */
  initialName?: string;
  onSaved?: (id: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent
          title={editing ? `Edit ${editing.name}` : "Create a tracker"}
          description={editing ? undefined : "Anything you want to keep an eye on, gently."}
          className="w-[min(94vw,40rem)]"
        >
          <BuilderForm
            key={editing?.id ?? "new"}
            editing={editing}
            initialName={initialName}
            onDone={(id) => {
              onOpenChange(false);
              onSaved?.(id);
            }}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}

function BuilderForm({ editing, initialName, onDone }: { editing?: Tracker; initialName?: string; onDone: (id: string) => void }) {
  const addTracker = useRoomtone((s) => s.addTracker);
  const updateTracker = useRoomtone((s) => s.updateTracker);
  const [f, setF] = useState<Form>(() => (editing ? toForm(editing) : { ...BLANK, name: initialName?.slice(0, 40) ?? "" }));
  // Until someone picks a tint or effect themselves, they follow the category.
  const [chose, setChose] = useState({ tint: !!editing, effect: !!editing });
  const [tried, setTried] = useState(false);
  const linked = !!templateFor(editing ?? {})?.link;
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));

  const setArea = (area: Area) => {
    const a = AREAS[area];
    const tint = area === "custom" ? f.tint : TINT_ORDER.find((t) => TINTS[t].color === a.color);
    set({ area, ...(chose.effect ? {} : { effect: a.effect }), ...(chose.tint || !tint ? {} : { tint }) });
  };

  const target = f.target.trim() === "" ? undefined : Number(f.target);
  const step = f.step.trim() === "" ? undefined : Number(f.step);
  const errors = {
    name: !f.name.trim() ? "Give it a name." : null,
    target:
      target !== undefined && !(target > 0)
        ? "Use a number above zero."
        : f.type === "progress" && target === undefined
          ? "Progress needs a total to reach."
          : null,
    step: step !== undefined && !(step > 0) ? "Use a number above zero." : null,
    days: f.frequency === "days" && f.days.length === 0 ? "Pick at least one day." : null,
  };
  const valid = !Object.values(errors).some(Boolean);

  const draft = (): TrackerDraft => ({
    name: f.name.trim().slice(0, 40),
    icon: f.icon,
    tint: f.tint,
    area: f.area,
    type: f.type,
    target: usesTarget(f.type, f.frequency) ? target : undefined,
    unit: usesUnit(f.type) && f.unit?.trim() ? f.unit.trim().slice(0, 16) : f.type === "timer" ? "min" : undefined,
    step: usesStep(f.type) ? step : undefined,
    combine: f.type === "number" ? f.combine : undefined,
    under: f.type === "number" && target !== undefined ? f.under : undefined,
    frequency: f.frequency,
    days: f.frequency === "days" ? [...f.days].sort() : [],
    reminder: f.reminder || undefined,
    onDashboard: f.onDashboard,
    xp: f.xp,
    effect: f.effect,
  });

  const save = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!valid) return;
    if (editing) {
      const d = draft();
      // Linked trackers keep what their page decides.
      const patch: Partial<TrackerDraft> = linked
        ? { name: d.name, icon: d.icon, tint: d.tint, effect: d.effect, onDashboard: d.onDashboard, reminder: d.reminder }
        : d;
      updateTracker(editing.id, patch);
      onDone(editing.id);
    } else {
      onDone(addTracker(draft()));
    }
  };

  const preview = draft();
  const err = (k: keyof typeof errors) => (tried ? errors[k] : null);
  const EffectIcon = EFFECTS[f.effect].icon;

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-6">
      {/* Live preview */}
      <div
        className="flex items-center gap-4 rounded-[24px] p-4"
        style={{ background: `linear-gradient(150deg, ${TINTS[f.tint].tint}, var(--card) 90%)` }}
        aria-live="polite"
      >
        <TrackerBadge icon={f.icon} tint={f.tint} size={52} />
        <div className="min-w-0 flex-1">
          <p className="display truncate text-[1.6rem] leading-none">{f.name.trim() || "Your tracker"}</p>
          <p className="mt-1.5 truncate text-sm text-ink-soft">
            {TYPES[f.type].label} · {frequencyLabel(preview)}
            {preview.target && f.type !== "check" && f.type !== "scale" && f.type !== "note" ? ` · ${amount(preview, preview.target)}` : ""}
          </p>
        </div>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-card-strong" title={`${EFFECTS[f.effect].label} in the meadow`}>
          <EffectIcon size={16} style={{ color: TINTS[f.tint].ink }} aria-hidden />
          <span className="sr-only">{EFFECTS[f.effect].label} in the meadow</span>
        </span>
      </div>

      <div>
        <label htmlFor="tracker-name" className="mb-2 block text-sm font-semibold">
          Name
        </label>
        <Input
          id="tracker-name"
          autoFocus={!editing}
          maxLength={40}
          value={f.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="Drink water, call mom, stretch"
          aria-invalid={!!err("name")}
          aria-describedby={err("name") ? "tracker-name-error" : undefined}
        />
        {err("name") && (
          <p id="tracker-name-error" className="mt-1.5 text-xs font-semibold text-[var(--life-ink)]">
            {err("name")}
          </p>
        )}
      </div>

      <Choices
        name="tracker-icon"
        legend="Icon"
        value={f.icon}
        options={ICON_KEYS}
        onChange={(icon) => set({ icon })}
        className="grid grid-cols-8 gap-1.5 sm:grid-cols-10"
        render={(k, checked) => {
          const Icon = TRACKER_ICONS[k];
          return (
            <span
              className={cn(
                "grid aspect-square w-full place-items-center rounded-full transition-colors",
                checked ? "text-[#4b2e4f]" : "bg-well text-ink-soft hover:bg-well-strong hover:text-ink",
              )}
              style={checked ? { background: TINTS[f.tint].color } : undefined}
            >
              <Icon size={17} strokeWidth={1.7} aria-hidden />
              <span className="sr-only">{k}</span>
            </span>
          );
        }}
      />

      <Choices
        name="tracker-tint"
        legend="Color tint"
        value={f.tint}
        options={TINT_ORDER}
        onChange={(tint) => {
          set({ tint });
          setChose((c) => ({ ...c, tint: true }));
        }}
        render={(t, checked) => (
          <span
            className={cn("grid h-10 w-10 place-items-center rounded-full transition-transform", checked && "scale-110 ring-2 ring-ink ring-offset-2 ring-offset-[var(--card-strong)]")}
            style={{ background: TINTS[t].color }}
          >
            <span className="sr-only">{TINTS[t].label}</span>
          </span>
        )}
      />

      {!linked && (
        <Choices
          name="tracker-area"
          legend="Category"
          hint="Harmony balances your day across the categories you track."
          value={f.area}
          options={AREA_ORDER}
          onChange={setArea}
          render={(a, checked) => {
            const Icon = AREAS[a].icon;
            return (
              <ChipFace checked={checked}>
                <Icon size={14} aria-hidden />
                {AREAS[a].label}
              </ChipFace>
            );
          }}
        />
      )}

      {linked ? (
        <p className="rounded-[20px] bg-well p-4 text-sm text-ink-soft">
          This tracker counts what you log on its own page, and its daily goal lives in Settings. You can still rename it and change how it looks.
        </p>
      ) : (
        <>
          <Choices
            name="tracker-type"
            legend="Tracker type"
            value={f.type}
            options={TYPE_ORDER}
            onChange={(type) => set({ type })}
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            render={(type, checked) => {
              const Icon = TYPES[type].icon;
              return (
                <span
                  className={cn(
                    "flex w-full flex-col items-start gap-1 rounded-[18px] p-3 text-left transition-colors",
                    checked ? "bg-ink text-bg" : "bg-well text-ink hover:bg-well-strong",
                  )}
                >
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <Icon size={15} aria-hidden />
                    {TYPES[type].label}
                  </span>
                  <span className={cn("text-xs", checked ? "opacity-80" : "text-ink-soft")}>{TYPES[type].how}</span>
                </span>
              );
            }}
          />
          <p className="-mt-3 text-xs text-ink-soft">For example: {TYPES[f.type].example.toLowerCase()}.</p>

          <Choices
            name="tracker-frequency"
            legend="Frequency"
            value={f.frequency}
            options={["daily", "weekly", "days"] as const}
            onChange={(frequency) => set({ frequency })}
            render={(fr, checked) => <ChipFace checked={checked}>{{ daily: "Daily", weekly: "Weekly", days: "Custom days" }[fr]}</ChipFace>}
          />
          {f.frequency === "days" && (
            <fieldset className="-mt-3">
              <legend className="sr-only">Days</legend>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_ORDER.map((d) => {
                  const on = f.days.includes(d);
                  return (
                    <label key={d} className="relative flex cursor-pointer">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => set({ days: on ? f.days.filter((x) => x !== d) : [...f.days, d] })}
                        className="peer sr-only"
                      />
                      <span className="rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)]">
                        <ChipFace checked={on} className="w-12 px-0">
                          {WEEKDAYS[d]}
                        </ChipFace>
                      </span>
                    </label>
                  );
                })}
              </div>
              {err("days") && <p className="mt-1.5 text-xs font-semibold text-[var(--life-ink)]">{err("days")}</p>}
            </fieldset>
          )}

          {(usesTarget(f.type, f.frequency) || usesUnit(f.type) || usesStep(f.type)) && (
            <div className="grid gap-4 sm:grid-cols-3">
              {usesTarget(f.type, f.frequency) && (
                <NumberField
                  id="tracker-target"
                  label={targetLabel(f.type, f.frequency)}
                  hint={f.type === "progress" ? undefined : "Optional"}
                  value={f.target}
                  onChange={(target) => set({ target })}
                  error={err("target")}
                />
              )}
              {usesUnit(f.type) && (
                <div>
                  <label htmlFor="tracker-unit" className="mb-2 block text-sm font-semibold">
                    Unit
                  </label>
                  <Input id="tracker-unit" maxLength={16} value={f.unit ?? ""} onChange={(e) => set({ unit: e.target.value })} placeholder="glasses, pages, km" />
                </div>
              )}
              {usesStep(f.type) && (
                <NumberField id="tracker-step" label="Each tap adds" hint="Optional" value={f.step} onChange={(step) => set({ step })} error={err("step")} placeholder="1" />
              )}
            </div>
          )}

          {f.type === "number" && (
            <div className="flex flex-col gap-4">
              <Choices
                name="tracker-combine"
                legend="When you log more than once a day"
                value={f.combine ?? "sum"}
                options={["sum", "last"] as const}
                onChange={(combine) => set({ combine })}
                render={(c, checked) => <ChipFace checked={checked}>{c === "sum" ? "Add them up" : "Keep the latest"}</ChipFace>}
              />
              {target !== undefined && (
                <Toggle label="Stay under the target" hint="For things like screen time or spending." checked={!!f.under} onChange={(under) => set({ under })} />
              )}
            </div>
          )}
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="tracker-reminder" className="mb-2 block text-sm font-semibold">
            Reminder time
          </label>
          <div className="flex items-center gap-2">
            <Input id="tracker-reminder" type="time" value={f.reminder ?? ""} onChange={(e) => set({ reminder: e.target.value || undefined })} className="flex-1" />
            {f.reminder && (
              <Button type="button" variant="ghost" size="sm" onClick={() => set({ reminder: undefined })}>
                Clear
              </Button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-ink-soft">Shown on its card. No notifications.</p>
        </div>
        {!linked && (
          <div>
            <label htmlFor="tracker-xp" className="mb-2 flex items-center justify-between text-sm font-semibold">
              XP value <span className="tabular text-ink-soft">{f.xp} XP</span>
            </label>
            <input
              id="tracker-xp"
              type="range"
              min={0}
              max={50}
              step={5}
              value={f.xp}
              onChange={(e) => set({ xp: Number(e.target.value) })}
              className="h-11 w-full cursor-pointer"
              style={{ accentColor: TINTS[f.tint].color }}
            />
            <p className="text-xs text-ink-soft">Earned as you reach the goal, never past it.</p>
          </div>
        )}
      </div>

      <Choices
        name="tracker-effect"
        legend="Scene effect"
        hint="What the meadow does when you log it."
        value={f.effect}
        options={EFFECT_ORDER}
        onChange={(effect) => {
          set({ effect });
          setChose((c) => ({ ...c, effect: true }));
        }}
        render={(e, checked) => {
          const Icon = EFFECTS[e].icon;
          return (
            <ChipFace checked={checked}>
              <Icon size={14} aria-hidden />
              {EFFECTS[e].label}
            </ChipFace>
          );
        }}
      />

      <Toggle
        label="Show on Today"
        hint="Off keeps it on its own page and in Trackers."
        checked={f.onDashboard}
        onChange={(onDashboard) => set({ onDashboard })}
      />

      <div className="flex items-center justify-end gap-2 border-t border-line pt-5">
        {tried && !valid && <p className="mr-auto text-xs font-semibold text-[var(--life-ink)]">Check the highlighted fields.</p>}
        <Button type="submit" variant="solid">
          {editing ? "Save changes" : "Create tracker"}
        </Button>
      </div>
    </form>
  );
}

function NumberField({
  id,
  label,
  hint,
  value,
  onChange,
  error,
  placeholder,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold">
        {label}
        {hint && <span className="text-xs font-normal text-ink-soft">{hint}</span>}
      </label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-semibold text-[var(--life-ink)]">
          {error}
        </p>
      )}
    </div>
  );
}
