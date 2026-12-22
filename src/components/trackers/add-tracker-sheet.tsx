"use client";

import { Check, Plus, Search, Sparkles } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { useRoomtone } from "@/lib/store";
import { frequencyLabel } from "@/lib/trackers/describe";
import { libraryTrackerId, LIBRARY, type TrackerTemplate } from "@/lib/trackers/library";
import { AREA_ORDER, AREAS, TYPES } from "@/lib/trackers/meta";
import { effectiveTrackers } from "@/lib/trackers/progress";
import type { Area } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChipFace, Choices } from "./choices";
import { TrackerBadge } from "./tracker-badge";
import { TrackerBuilder } from "./tracker-builder";

const AREAS_WITH_TEMPLATES = AREA_ORDER.filter((a) => LIBRARY.some((t) => t.area === a));
type Filter = "all" | Area;

/** "Add tracker": the library by category, a search, and a way to build your own. */
export function AddTrackerSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [building, setBuilding] = useState(false);
  const [name, setName] = useState<string | undefined>();
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        {open && (
          <DialogContent title="Add a tracker" description="Pick from the library, or make one that's yours." className="w-[min(94vw,38rem)]">
            <Library
              onCustom={(n) => {
                setName(n);
                onOpenChange(false);
                setBuilding(true);
              }}
            />
          </DialogContent>
        )}
      </Dialog>
      <TrackerBuilder open={building} onOpenChange={setBuilding} initialName={name} />
    </>
  );
}

function Library({ onCustom }: { onCustom: (name?: string) => void }) {
  const trackers = useRoomtone((s) => s.trackers);
  const add = useRoomtone((s) => s.addFromTemplate);
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<Filter>("all");
  const q = useDeferredValue(query.trim().toLowerCase());

  const state = useMemo(() => {
    const list = effectiveTrackers(trackers);
    return (tpl: TrackerTemplate) => {
      const t = list.find((x) => x.id === libraryTrackerId(tpl.id));
      return !t ? "new" : t.archived ? "removed" : "added";
    };
  }, [trackers]);

  const results = LIBRARY.filter(
    (t) =>
      (area === "all" || t.area === area) &&
      (!q || t.name.toLowerCase().includes(q) || t.blurb.toLowerCase().includes(q) || AREAS[t.area].label.toLowerCase().includes(q)),
  );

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
        onClick={() => onCustom()}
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
        {results.map((tpl) => {
          const s = state(tpl);
          return (
            <li key={tpl.id} className="flex items-center gap-3.5 rounded-[20px] p-2.5 transition-colors hover:bg-well">
              <TrackerBadge icon={tpl.icon} tint={tpl.tint} size={44} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{tpl.name}</p>
                <p className="truncate text-sm text-ink-soft">{tpl.blurb}</p>
                <p className="truncate text-xs text-ink-faint">
                  {AREAS[tpl.area].label} · {TYPES[tpl.type].label} · {frequencyLabel({ ...tpl, days: tpl.days ?? [] })}
                </p>
              </div>
              <button
                type="button"
                disabled={s === "added"}
                onClick={() => add(tpl.id)}
                aria-label={s === "added" ? `${tpl.name} is on your list` : s === "removed" ? `Add ${tpl.name} back` : `Add ${tpl.name}`}
                className={cn(
                  "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[0.8rem] font-semibold transition-colors disabled:cursor-default",
                  s === "added" ? "bg-transparent text-ink-soft" : "bg-ink text-bg hover:bg-[color-mix(in_oklab,var(--ink)_88%,var(--lavender))]",
                )}
              >
                {s === "added" ? <Check size={15} aria-hidden /> : <Plus size={15} aria-hidden />}
                {s === "added" ? "Added" : s === "removed" ? "Add back" : "Add"}
              </button>
            </li>
          );
        })}
        {results.length === 0 && (
          <li className="py-8 text-center text-sm text-ink-soft">
            Nothing called “{query.trim()}” yet.{" "}
            <button type="button" onClick={() => onCustom(query.trim())} className="cursor-pointer font-semibold text-ink underline underline-offset-4">
              Create it
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
