"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useHydrated } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { AREAS } from "@/lib/trackers/meta";
import { listedTrackers } from "@/lib/trackers/progress";
import type { Area } from "@/lib/types";
import { plural } from "@/lib/utils";
import { AddTrackerSheet } from "./add-tracker-sheet";
import { TrackerLine } from "./tracker-card";

/**
 * A category page opens with that category's trackers, the same ones Today and
 * Harmony count, so the page reads as a closer look at the category rather than
 * a separate place.
 */
export function AreaTrackers({ area }: { area: Area }) {
  const hydrated = useHydrated();
  const all = useRoomtone((s) => s.trackers);
  const { active, paused } = useMemo(() => {
    const mine = listedTrackers(all).filter((t) => t.area === area);
    return { active: mine.filter((t) => !t.paused), paused: mine.filter((t) => t.paused).length };
  }, [all, area]);
  const [adding, setAdding] = useState(false);
  const label = AREAS[area].label;
  if (!hydrated) return null;

  return (
    <Card as="section" aria-labelledby={`${area}-trackers-title`} className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1.5 pb-1">
        <div className="min-w-0">
          <h2 id={`${area}-trackers-title`} className="display text-[1.45rem] leading-tight">
            {label} trackers
          </h2>
          <p className="text-sm text-ink-soft">
            {active.length ? "The same ones Today and Harmony count. Log here or there." : `Nothing in ${label} on Today yet.`}
            {paused > 0 && (
              <>
                {" "}
                <Link href="/trackers" className="underline underline-offset-4 hover:text-ink">
                  {plural(paused, "paused tracker")}
                </Link>
                .
              </>
            )}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
          <Plus size={15} aria-hidden /> Add a {label} tracker
        </Button>
      </div>
      {active.length > 0 && (
        <ul className="mt-2 grid gap-x-3 lg:grid-cols-2">
          {active.map((t) => (
            <TrackerLine key={t.id} tracker={t} />
          ))}
        </ul>
      )}
      <AddTrackerSheet open={adding} onOpenChange={setAdding} area={area} />
    </Card>
  );
}
