"use client";

import { Check, Play, Plus, RotateCcw, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { useRoomtone } from "@/lib/store";
import { frequencyLabel } from "@/lib/trackers/describe";
import { libraryTrackerId, LIBRARY, type TrackerTemplate } from "@/lib/trackers/library";
import { AREA_ORDER, AREAS, TYPES } from "@/lib/trackers/meta";
import { effectiveTrackers } from "@/lib/trackers/progress";
import type { Area, Tracker } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChipFace, Choices } from "./choices";
import { TrackerBadge } from "./tracker-badge";
import { trackerHref } from "./tracker-card";
import { TrackerBuilder } from "./tracker-builder";

const AREAS_WITH_TEMPLATES = AREA_ORDER.filter((a) => LIBRARY.some((t) => t.area === a));
type Filter = "all" | Area;

/** "Add tracker": the library by category, a search, and a way to build your own. */
export function AddTrackerSheet({
  open,
  onOpenChange,
  area,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Open on this category, e.g. from its page. */
  area?: Area;
}) {
  const [building, setBuilding] = useState(false);
  const [name, setName] = useState<string | undefined>();
  const [startIn, setStartIn] = useState<Area | undefined>();
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {open && (
          <DialogContent title="Add a tracker" description="Pick from the library, or make one that's yours." className="w-[min(94vw,38rem)]">
            <Library
              initialArea={area && AREAS_WITH_TEMPLATES.includes(area) ? area : "all"}
              onCustom={(n, chosen) => {
                setName(n);
                setStartIn(chosen ?? area);
                onOpenChange(false);
                setBuilding(true);
              }}
            />
          </DialogContent>
        )}
      </Dialog>
      <TrackerBuilder open={building} onOpenChange={setBuilding} initialName={name} initialArea={startIn} />
    </>
  );
}

type State = "new" | "added" | "paused" | "archived";

const stateOf = (t: Tracker | undefined): State => (!t ? "new" : t.archived ? "archived" : t.paused ? "paused" : "added");

function Library({ onCustom, initialArea }: { onCustom: (name?: string, area?: Area) => void; initialArea: Filter }) {
  const trackers = useRoomtone((s) => s.trackers);
  const add = useRoomtone((s) => s.addFromTemplate);
  const pause = useRoomtone((s) => s.pauseTracker);
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<Filter>(initialArea);
  const q = useDeferredValue(query.trim().toLowerCase());

  const { state, yours } = useMemo(() => {
    const list = effectiveTrackers(trackers);
    return {
      state: (tpl: TrackerTemplate) => stateOf(list.find((x) => x.id === libraryTrackerId(tpl.id))),
      // Your own trackers, so a search shows what you already have before offering to make it again.
      yours: list.filter((t) => !t.templateId),
    };
  }, [trackers]);

  const results = LIBRARY.filter(
    (t) =>
      (area === "all" || t.area === area) &&
      (!q || t.name.toLowerCase().includes(q) || t.blurb.toLowerCase().includes(q) || AREAS[t.area].label.toLowerCase().includes(q)),
  );
  const own = q ? yours.filter((t) => t.name.toLowerCase().includes(q) && (area === "all" || t.area === area)) : [];
  const exact = q && [...yours, ...LIBRARY].some((t) => t.name.toLowerCase() === q);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search trackers" aria-label="Search trackers" className="pl-10" />
      </div>

      <Choices
        name="library-area"
        legend="Category"
        hideLegend
        value={area}
        options={["all", ...AREAS_WITH_TEMPLATES] as Filter[]}
        onChange={setArea}
        render={(a, checked) => <ChipFace checked={checked}>{a === "all" ? "All" : AREAS[a].label}</ChipFace>}
      />

      <button
        type="button"
        onClick={() => onCustom(undefined, area === "all" ? undefined : area)}
        className="flex cursor-pointer items-center gap-4 rounded-[22px] border border-dashed border-line p-4 text-left transition-colors hover:bg-well"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-well-strong" aria-hidden>
          <Sparkles size={19} strokeWidth={1.7} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Create custom</span>
          <span className="block text-sm text-ink-soft">Your own name, icon, color, type and goal.</span>
        </span>
        <Plus size={18} className="shrink-0 text-ink-soft" aria-hidden />
      </button>

      <ul className="flex flex-col gap-1" aria-label="Tracker library" aria-live="polite">
        {own.map((t) => (
          <li key={t.id} className="flex items-center gap-3.5 rounded-[20px] p-2.5">
            <TrackerBadge icon={t.icon} tint={t.tint} size={44} />
            <div className="min-w-0 flex-1">
              <Link href={trackerHref(t)} className="block truncate font-semibold hover:underline">
                {t.name}
              </Link>
              <p className="truncate text-sm text-ink-soft">Yours · {AREAS[t.area].label}</p>
            </div>
            <StateAction state={stateOf(t)} name={t.name} onAdd={() => (t.archived ? useRoomtone.getState().restoreTracker(t.id) : pause(t.id, false))} />
          </li>
        ))}
        {results.map((tpl) => {
          const s = state(tpl);
          return (
            <li key={tpl.id} className="flex items-center gap-3.5 rounded-[20px] p-2.5 transition-colors hover:bg-well">
              <TrackerBadge icon={tpl.icon} tint={tpl.tint} size={44} className={cn(s === "added" && "opacity-60")} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{tpl.name}</p>
                <p className="truncate text-sm text-ink-soft">{tpl.blurb}</p>
                <p className="truncate text-xs text-ink-faint">
                  {AREAS[tpl.area].label} · {TYPES[tpl.type].label} · {frequencyLabel({ ...tpl, days: tpl.days ?? [] })}
                </p>
              </div>
              <StateAction state={s} name={tpl.name} onAdd={() => (s === "paused" ? pause(libraryTrackerId(tpl.id), false) : add(tpl.id))} />
            </li>
          );
        })}
        {results.length === 0 && own.length === 0 && (
          <li className="py-8 text-center text-sm text-ink-soft">
            Nothing called “{query.trim()}” yet.{" "}
            <button type="button" onClick={() => onCustom(query.trim(), area === "all" ? undefined : area)} className="cursor-pointer font-semibold text-ink underline underline-offset-4">
              Create it
            </button>
          </li>
        )}
        {q && !exact && (results.length > 0 || own.length > 0) && (
          <li className="pt-2 text-center text-sm text-ink-soft">
            Not quite it?{" "}
            <button type="button" onClick={() => onCustom(query.trim(), area === "all" ? undefined : area)} className="cursor-pointer font-semibold text-ink underline underline-offset-4">
              Create “{query.trim()}”
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

/** Add, or say plainly that it's already yours: added, paused or archived. */
function StateAction({ state, name, onAdd }: { state: State; name: string; onAdd: () => void }) {
  if (state === "added") {
    return (
      <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-well-strong px-3.5 text-[0.8rem] font-semibold text-ink-soft">
        <Check size={15} strokeWidth={2.4} aria-hidden /> Added
        <span className="sr-only">: {name} is already in your trackers</span>
      </span>
    );
  }
  const Icon = state === "paused" ? Play : state === "archived" ? RotateCcw : Plus;
  const label = state === "paused" ? "Resume" : state === "archived" ? "Restore" : "Add";
  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label={`${label} ${name}`}
      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-3.5 text-[0.8rem] font-semibold text-bg transition-colors hover:bg-[color-mix(in_oklab,var(--ink)_88%,var(--lavender))]"
    >
      <Icon size={15} aria-hidden />
      {label}
    </button>
  );
}
