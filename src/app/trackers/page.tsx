"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, Play, Plus, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { AREA_PAGES } from "@/components/shell/nav";
import { AddTrackerSheet } from "@/components/trackers/add-tracker-sheet";
import { ShowOnToday } from "@/components/trackers/choices";
import { ArchiveDialog, keptLine, TrackerMenu, useTrackerHistory } from "@/components/trackers/lifecycle";
import { trackerHref } from "@/components/trackers/tracker-card";
import { TrackerBadge } from "@/components/trackers/tracker-badge";
import { TrackerBuilder } from "@/components/trackers/tracker-builder";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHead } from "@/components/ui/section";
import { useRoomtone } from "@/lib/store";
import { frequencyLabel } from "@/lib/trackers/describe";
import { CORE, isCore } from "@/lib/trackers/library";
import { AREAS, TYPES } from "@/lib/trackers/meta";
import { byPosition, coreVisible, effectiveTrackers, listedTrackers } from "@/lib/trackers/progress";
import type { Tracker } from "@/lib/types";
import { cn } from "@/lib/utils";

const CORE_BLURB: Record<(typeof CORE)[number]["id"], string> = {
  "core-life": "Sleep, water, mood and energy",
  "core-planning": "Today and tonight's list, and this week's goals",
  "core-harmony": "How evenly your day is spread across what you track",
  "core-journal": "A daily reflection and gratitude",
};

export default function TrackersPage() {
  const all = useRoomtone((s) => s.trackers);
  const listed = useMemo(() => listedTrackers(all), [all]);
  const archived = useMemo(() => effectiveTrackers(all).filter((t) => t.archived && !isCore(t)).sort(byPosition), [all]);
  const setOnDashboard = useRoomtone((s) => s.setOnDashboard);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Tracker | null>(null);
  const [archiving, setArchiving] = useState<Tracker | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Trackers" lead="Choose what your days hold. Pause or archive anything; what you've logged is always kept." focus={PAGE_FOCUS.trackers}>
        <div>
          <Button variant="glass" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add tracker
          </Button>
        </div>
      </PageHeader>

      <Card as="section" aria-labelledby="yours-title" className="p-6 sm:p-7">
        <SectionHead id="yours-title" title="Yours" lead="In the order they appear on Today. Paused ones sit out of Today and Harmony until you resume them." />
        {listed.length === 0 ? (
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
            {listed.map((t, i) => (
              <TrackerRow
                key={t.id}
                tracker={t}
                first={i === 0}
                last={i === listed.length - 1}
                onEdit={() => setEditing(t)}
                onArchive={() => setArchiving(t)}
              />
            ))}
          </ul>
        )}
      </Card>

      <Card as="section" aria-labelledby="core-title" className="p-6 sm:p-7">
        <SectionHead id="core-title" title="Always here" lead="The calm base of Today. Hide a card if you don't need it; it's never removed." />
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {CORE.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{c.name}</span>
                <span className="mt-0.5 block text-xs text-ink-soft">{CORE_BLURB[c.id]}</span>
              </span>
              <ShowOnToday name={c.name} checked={coreVisible(all, c.id)} onChange={(on) => setOnDashboard(c.id, on)} />
            </li>
          ))}
        </ul>
      </Card>

      {archived.length > 0 && (
        <Card as="section" aria-labelledby="archived-title" className="p-6 sm:p-7">
          <SectionHead id="archived-title" title="Archived" lead="Out of the way, with their history and XP kept. Restore one and it picks up where it left off." />
          <ul className="mt-4 flex flex-col gap-2">
            {archived.map((t) => (
              <ArchivedRow key={t.id} tracker={t} />
            ))}
          </ul>
        </Card>
      )}

      <AddTrackerSheet open={adding} onOpenChange={setAdding} />
      <TrackerBuilder open={!!editing} onOpenChange={(o) => !o && setEditing(null)} editing={editing ?? undefined} />
      {archiving && <ArchiveDialog tracker={archiving} open onOpenChange={(o) => !o && setArchiving(null)} />}
    </div>
  );
}

/** The category, linked to its own page when it has one. */
function AreaLabel({ tracker: t }: { tracker: Tracker }) {
  const page = AREA_PAGES[t.area];
  if (!page) return <>{AREAS[t.area].label}</>;
  return (
    <Link href={page} className="relative z-10 underline decoration-line underline-offset-4 hover:text-ink hover:decoration-current">
      {AREAS[t.area].label}
    </Link>
  );
}

function TrackerRow({
  tracker: t,
  first,
  last,
  onEdit,
  onArchive,
}: {
  tracker: Tracker;
  first: boolean;
  last: boolean;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const move = useRoomtone((s) => s.moveTracker);
  const pause = useRoomtone((s) => s.pauseTracker);
  const setOnDashboard = useRoomtone((s) => s.setOnDashboard);
  return (
    <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[22px] p-3 sm:flex-nowrap", t.paused ? "border border-dashed border-line" : "bg-well")}>
      <TrackerBadge icon={t.icon} tint={t.tint} size={44} className={cn(t.paused && "opacity-55 grayscale-[0.4]")} />
      <div className="min-w-0 flex-1">
        <Link href={trackerHref(t)} className="block truncate font-semibold hover:underline">
          {t.name}
        </Link>
        <p className="truncate text-sm text-ink-soft">
          {t.paused ? (
            "Paused · off Today and Harmony"
          ) : (
            <>
              <AreaLabel tracker={t} /> · {TYPES[t.type].label} · {frequencyLabel(t)}
              {t.reminder ? ` · ${t.reminder}` : ""}
            </>
          )}
        </p>
      </div>
      <div className="flex w-full items-center justify-end gap-1 sm:w-auto">
        {t.paused ? (
          <Button variant="soft" size="sm" onClick={() => pause(t.id, false)} className="mr-1">
            <Play size={14} aria-hidden /> Resume
          </Button>
        ) : (
          <ShowOnToday name={t.name} checked={t.onDashboard} onChange={(on) => setOnDashboard(t.id, on)} className="mr-1" />
        )}
        <Button variant="ghost" size="icon-sm" disabled={first} onClick={() => move(t.id, -1)} aria-label={`Move ${t.name} up`}>
          <ArrowUp size={16} />
        </Button>
        <Button variant="ghost" size="icon-sm" disabled={last} onClick={() => move(t.id, 1)} aria-label={`Move ${t.name} down`}>
          <ArrowDown size={16} />
        </Button>
        <TrackerMenu tracker={t} onEdit={onEdit} onArchive={onArchive} />
      </div>
    </li>
  );
}

function ArchivedRow({ tracker: t }: { tracker: Tracker }) {
  const restore = useRoomtone((s) => s.restoreTracker);
  const history = useTrackerHistory(t);
  return (
    <li className="flex items-center gap-3 rounded-[22px] p-3">
      <TrackerBadge icon={t.icon} tint={t.tint} size={40} className="opacity-70" />
      <div className="min-w-0 flex-1">
        <Link href={trackerHref(t)} className="block truncate font-semibold hover:underline">
          {t.name}
        </Link>
        <p className="truncate text-sm text-ink-soft">{keptLine(history)}</p>
      </div>
      <Button variant="soft" size="sm" onClick={() => restore(t.id)}>
        <RotateCcw size={14} aria-hidden /> Restore
      </Button>
    </li>
  );
}
