"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Pencil, Plus, RotateCcw, Trash } from "lucide-react";
import { useMemo, useState } from "react";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { AddTrackerSheet } from "@/components/trackers/add-tracker-sheet";
import { Toggle } from "@/components/trackers/choices";
import { trackerHref } from "@/components/trackers/tracker-card";
import { TrackerBadge } from "@/components/trackers/tracker-badge";
import { TrackerBuilder } from "@/components/trackers/tracker-builder";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHead } from "@/components/ui/section";
import { useActiveTrackers } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { frequencyLabel } from "@/lib/trackers/describe";
import { CORE, isCore } from "@/lib/trackers/library";
import { AREAS, TYPES } from "@/lib/trackers/meta";
import { byPosition, coreVisible, effectiveTrackers } from "@/lib/trackers/progress";
import type { Tracker } from "@/lib/types";

const CORE_BLURB: Record<(typeof CORE)[number]["id"], string> = {
  "core-life": "Sleep, water, mood and energy",
  "core-planning": "Today and tonight's list, and this week's goals",
  "core-harmony": "How evenly your day is spread across what you track",
  "core-journal": "A daily reflection and gratitude",
};

export default function TrackersPage() {
  const all = useRoomtone((s) => s.trackers);
  const active = useActiveTrackers();
  const removed = useMemo(() => effectiveTrackers(all).filter((t) => t.archived && !isCore(t)).sort(byPosition), [all]);
  const setOnDashboard = useRoomtone((s) => s.setOnDashboard);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Tracker | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Trackers" lead="Choose what your days hold. Hide anything from Today; nothing you've logged is ever lost." focus={PAGE_FOCUS.trackers}>
        <div>
          <Button variant="glass" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add tracker
          </Button>
        </div>
      </PageHeader>

      <Card as="section" aria-labelledby="yours-title" className="p-6 sm:p-7">
        <SectionHead id="yours-title" title="Yours" lead="In the order they appear on Today." />
        {active.length === 0 ? (
          <EmptyState
            title="Nothing tracked yet"
            hint="Add one or two things you'd like your days to hold."
            action={
              <Button variant="solid" onClick={() => setAdding(true)}>
                <Plus size={16} /> Add tracker
              </Button>
            }
          />
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {active.map((t, i) => (
              <TrackerRow key={t.id} tracker={t} first={i === 0} last={i === active.length - 1} onEdit={() => setEditing(t)} />
            ))}
          </ul>
        )}
      </Card>

      <Card as="section" aria-labelledby="core-title" className="p-6 sm:p-7">
        <SectionHead id="core-title" title="Always here" lead="The calm base of Today. Hide a card if you don't need it; it's never removed." />
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {CORE.map((c) => (
            <li key={c.id} className="py-3.5 first:pt-0 last:pb-0">
              <Toggle label={c.name} hint={CORE_BLURB[c.id]} checked={coreVisible(all, c.id)} onChange={(on) => setOnDashboard(c.id, on)} />
            </li>
          ))}
        </ul>
      </Card>

      {removed.length > 0 && (
        <Card as="section" aria-labelledby="removed-title" className="p-6 sm:p-7">
          <SectionHead id="removed-title" title="Removed" lead="Their history is kept. Add one back and it picks up where it left off." />
          <ul className="mt-4 flex flex-col gap-2">
            {removed.map((t) => (
              <RemovedRow key={t.id} tracker={t} />
            ))}
          </ul>
        </Card>
      )}

      <AddTrackerSheet open={adding} onOpenChange={setAdding} />
      <TrackerBuilder open={!!editing} onOpenChange={(o) => !o && setEditing(null)} editing={editing ?? undefined} />
    </div>
  );
}

function TrackerRow({ tracker: t, first, last, onEdit }: { tracker: Tracker; first: boolean; last: boolean; onEdit: () => void }) {
  const move = useRoomtone((s) => s.moveTracker);
  const remove = useRoomtone((s) => s.removeTracker);
  const setOnDashboard = useRoomtone((s) => s.setOnDashboard);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[22px] bg-well p-3 sm:flex-nowrap">
      <TrackerBadge icon={t.icon} tint={t.tint} size={44} />
      <div className="min-w-0 flex-1">
        <Link href={trackerHref(t)} className="block truncate font-semibold hover:underline">
          {t.name}
        </Link>
        <p className="truncate text-sm text-ink-soft">
          {AREAS[t.area].label} · {TYPES[t.type].label} · {frequencyLabel(t)}
          {t.reminder ? ` · ${t.reminder}` : ""}
        </p>
      </div>
      <div className="flex w-full items-center justify-end gap-1 sm:w-auto">
        <label className="mr-2 flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-soft">
          <input type="checkbox" checked={t.onDashboard} onChange={(e) => setOnDashboard(t.id, e.target.checked)} className="h-4 w-4 cursor-pointer accent-[var(--ink)]" />
          On Today
        </label>
        <Button variant="ghost" size="icon-sm" disabled={first} onClick={() => move(t.id, -1)} aria-label={`Move ${t.name} up`}>
          <ArrowUp size={16} />
        </Button>
        <Button variant="ghost" size="icon-sm" disabled={last} onClick={() => move(t.id, 1)} aria-label={`Move ${t.name} down`}>
          <ArrowDown size={16} />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${t.name}`}>
          <Pencil size={15} />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={() => remove(t.id)} aria-label={`Remove ${t.name}`}>
          <Trash size={15} />
        </Button>
      </div>
    </li>
  );
}

function RemovedRow({ tracker: t }: { tracker: Tracker }) {
  const restore = useRoomtone((s) => s.restoreTracker);
  const count = useRoomtone((s) => s.trackerEntries.filter((e) => e.trackerId === t.id).length);
  return (
    <li className="flex items-center gap-3 rounded-[22px] p-3 opacity-80">
      <TrackerBadge icon={t.icon} tint={t.tint} size={40} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{t.name}</p>
        <p className="truncate text-sm text-ink-soft">{count ? `${count} ${count === 1 ? "entry" : "entries"} kept` : AREAS[t.area].label}</p>
      </div>
      <Button variant="soft" size="sm" onClick={() => restore(t.id)}>
        <RotateCcw size={14} /> Add back
      </Button>
    </li>
  );
}
