"use client";

import { Archive, Check, Ellipsis, Pause, Pencil, Play, RotateCcw } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useRoomtone } from "@/lib/store";
import { templateFor } from "@/lib/trackers/library";
import { AREAS } from "@/lib/trackers/meta";
import type { Tracker } from "@/lib/types";
import { plural } from "@/lib/utils";

/** What a tracker has collected so far: its entries and their XP, or, for linked trackers, the page that keeps them. */
export function useTrackerHistory(t: Tracker) {
  const link = templateFor(t)?.link;
  const entries = useRoomtone((s) => (link ? 0 : s.trackerEntries.filter((e) => e.trackerId === t.id).length));
  const xp = useRoomtone((s) => (link ? 0 : s.trackerEntries.reduce((n, e) => (e.trackerId === t.id ? n + e.xp : n), 0)));
  return { linked: !!link, entries, xp, page: AREAS[t.area].label };
}

/** One sentence on what is kept, for rows and confirmations. */
export function keptLine(h: ReturnType<typeof useTrackerHistory>) {
  if (h.linked) return `What you logged stays on the ${h.page} page.`;
  if (!h.entries) return "Nothing logged yet.";
  return `${plural(h.entries, "entry", "entries")} and ${h.xp} XP kept.`;
}

/**
 * Archiving asks first, and says exactly what happens: the tracker leaves Today
 * and Harmony, its history and XP stay, and it can come back.
 */
export function ArchiveDialog({ tracker: t, open, onOpenChange }: { tracker: Tracker; open: boolean; onOpenChange: (open: boolean) => void }) {
  const archive = useRoomtone((s) => s.archiveTracker);
  const pause = useRoomtone((s) => s.pauseTracker);
  const h = useTrackerHistory(t);
  const done = (fn: () => void) => () => {
    fn();
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent title={`Archive ${t.name}?`} description="Archived trackers move out of your list. Nothing is deleted.">
          <ul className="flex flex-col gap-2.5 text-sm">
            <Point>It leaves Today and stops counting toward Harmony. Anything already logged today still counts for today.</Point>
            <Point>
              {h.linked
                ? `What you logged stays on the ${h.page} page, with its XP.`
                : h.entries
                  ? `Its ${plural(h.entries, "entry", "entries")} and the ${h.xp} XP they earned stay.`
                  : "It has no entries yet, so there's nothing to keep."}
            </Point>
            <Point>Restore it from Archived on the Trackers page whenever you like. It picks up where it left off.</Point>
          </ul>
          {!t.paused && <p className="mt-4 text-sm text-ink-soft">Only stepping away for a while? Pausing keeps it in your list, ready to resume.</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            {!t.paused && (
              <Button variant="ghost" onClick={done(() => pause(t.id, true))}>
                <Pause size={15} aria-hidden /> Pause instead
              </Button>
            )}
            <Button variant="solid" onClick={done(() => archive(t.id))}>
              <Archive size={15} aria-hidden /> Archive
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

function Point({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Check size={16} className="mt-0.5 shrink-0 text-ink-soft" aria-hidden />
      <span>{children}</span>
    </li>
  );
}

const ITEM =
  "flex h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-sm font-semibold outline-none data-[highlighted]:bg-well";

/** Edit, pause or resume, and archive or restore, behind one button. */
export function TrackerMenu({ tracker: t, onEdit, onArchive }: { tracker: Tracker; onEdit: () => void; onArchive: () => void }) {
  const pause = useRoomtone((s) => s.pauseTracker);
  const restore = useRoomtone((s) => s.restoreTracker);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`More for ${t.name}`}>
          <Ellipsis size={17} />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} collisionPadding={12} className="card z-[60] min-w-52 bg-card-strong p-1.5">
          <DropdownMenu.Item className={ITEM} onSelect={onEdit}>
            <Pencil size={15} aria-hidden /> Edit
          </DropdownMenu.Item>
          {t.archived ? (
            <DropdownMenu.Item className={ITEM} onSelect={() => restore(t.id)}>
              <RotateCcw size={15} aria-hidden /> Restore
            </DropdownMenu.Item>
          ) : (
            <>
              <DropdownMenu.Item className={ITEM} onSelect={() => pause(t.id, !t.paused)}>
                {t.paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
                {t.paused ? "Resume" : "Pause for now"}
              </DropdownMenu.Item>
              <DropdownMenu.Item className={ITEM} onSelect={onArchive}>
                <Archive size={15} aria-hidden /> Archive…
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
