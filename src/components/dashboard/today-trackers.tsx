"use client";

import Link from "next/link";
import { LayoutGrid, Plus, Rows3, Settings2 } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { AddTrackerSheet } from "@/components/trackers/add-tracker-sheet";
import { TrackerCard, TrackerLine } from "@/components/trackers/tracker-card";
import { TrackerPicker } from "@/components/trackers/tracker-picker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Lift, Rise } from "@/components/ui/motion";
import { useActiveTrackers, useHydrated } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { DEFAULT_TEMPLATE_IDS, type CoreId } from "@/lib/trackers/library";
import { coreVisible } from "@/lib/trackers/progress";
import { cn } from "@/lib/utils";
import { CategoryCard, LifeLine } from "./category-card";

/* Cards or rows is a choice for this device, like a window size, so it isn't synced. */
type View = "cards" | "rows";
const VIEW_KEY = "roomtone:today-view";
const viewListeners = new Set<() => void>();

function useTodayView(): [View, (v: View) => void] {
  const view = useSyncExternalStore<View>(
    (cb) => {
      viewListeners.add(cb);
      window.addEventListener("storage", cb);
      return () => {
        viewListeners.delete(cb);
        window.removeEventListener("storage", cb);
      };
    },
    () => (localStorage.getItem(VIEW_KEY) === "rows" ? "rows" : "cards"),
    () => "cards",
  );
  const set = (v: View) => {
    localStorage.setItem(VIEW_KEY, v);
    viewListeners.forEach((l) => l());
  };
  return [view, set];
}

function ViewSwitch({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const options = [
    { id: "cards", label: "Cards", icon: LayoutGrid },
    { id: "rows", label: "Rows", icon: Rows3 },
  ] as const;
  return (
    <div role="group" aria-label="Show trackers as" className="flex rounded-full bg-well p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={view === o.id}
          aria-label={o.label}
          title={o.label}
          onClick={() => onChange(o.id)}
          className={cn(
            "grid h-9 w-9 cursor-pointer place-items-center rounded-full transition-colors",
            view === o.id ? "bg-card-strong text-ink shadow-sm" : "text-ink-soft hover:text-ink",
          )}
        >
          <o.icon size={16} aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** Today's tracker cards, the Life card, and a tile for adding more. */
export function TodayTrackers() {
  const trackers = useActiveTrackers().filter((t) => t.onDashboard);
  const showLife = useRoomtone((s) => coreVisible(s.trackers, "core-life"));
  const [adding, setAdding] = useState(false);
  const [view, setView] = useTodayView();
  let i = 2;
  return (
    <section aria-labelledby="trackers-title" className="flex flex-col gap-3 sm:gap-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 id="trackers-title" className="display whitespace-nowrap text-[1.7rem] leading-none">
          Your trackers
        </h2>
        <div className="flex items-center gap-1">
          <ViewSwitch view={view} onChange={setView} />
          <Link href="/trackers" className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-soft hover:bg-well hover:text-ink">
            <Settings2 size={15} aria-hidden /> <span className="max-sm:sr-only">Manage</span>
          </Link>
        </div>
      </div>
      {view === "rows" ? (
        <Rise index={2}>
          <Card className="p-2 sm:p-3">
            <ul className="grid gap-x-3 2xl:grid-cols-2">
              {trackers.map((t) => (
                <TrackerLine key={t.id} tracker={t} />
              ))}
              {showLife && <LifeLine />}
            </ul>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-1 flex w-full cursor-pointer items-center gap-3 rounded-[22px] p-2.5 text-left text-sm font-semibold text-ink-soft transition-colors hover:bg-well hover:text-ink"
            >
              <span className="grid h-[50px] w-[50px] place-items-center rounded-full border-2 border-dashed border-line" aria-hidden>
                <Plus size={18} />
              </span>
              Add tracker
            </button>
          </Card>
        </Rise>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1680px]:grid-cols-4">
          {trackers.map((t) => (
            <Rise key={t.id} index={i++} className="min-w-0">
              <Lift>
                <TrackerCard tracker={t} />
              </Lift>
            </Rise>
          ))}
          {showLife && (
            <Rise index={i++} className="min-w-0">
              <Lift tap>
                <CategoryCard category="life" />
              </Lift>
            </Rise>
          )}
          <Rise index={i++} className="min-w-0">
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex h-full min-h-44 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-line p-5 text-center text-ink-soft transition-colors duration-300 hover:border-[color-mix(in_oklab,var(--lavender)_60%,transparent)] hover:bg-well hover:text-ink"
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-well-strong" aria-hidden>
                <Plus size={20} />
              </span>
              <span>
                <span className="display block text-[1.5rem] leading-none text-ink">Add tracker</span>
                <span className="mt-1 block text-sm">From the library, or your own</span>
              </span>
            </button>
          </Rise>
        </div>
      )}
      <AddTrackerSheet open={adding} onOpenChange={setAdding} />
    </section>
  );
}

/** A core card that can be hidden from Today (in Trackers), but never removed. */
export function CoreSlot({ id, children }: { id: CoreId; children: ReactNode }) {
  const visible = useRoomtone((s) => coreVisible(s.trackers, id));
  return visible ? children : null;
}

/** For anyone who hasn't chosen trackers yet: an invitation, not a requirement. */
export function TrackersWelcome() {
  const hydrated = useHydrated();
  const never = useRoomtone((s) => s.trackers.length === 0);
  const choose = useRoomtone((s) => s.chooseTrackers);
  const [open, setOpen] = useState(false);
  if (!hydrated || !never) return null;
  return (
    <Card
      as="section"
      aria-labelledby="welcome-trackers"
      className="mb-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6 lg:mb-6"
      style={{ backgroundImage: "linear-gradient(120deg, var(--code-tint), transparent 70%)" }}
    >
      <div className="min-w-0 flex-1">
        <h2 id="welcome-trackers" className="display text-[1.7rem] leading-tight">
          What do you want your days to hold?
        </h2>
        <p className="mt-1 text-sm text-ink-soft">Pick three to six things to track. Today will show just those, and Harmony will balance across them.</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button variant="ghost" onClick={() => choose(DEFAULT_TEMPLATE_IDS)}>
          Keep these three
        </Button>
        <Button variant="solid" onClick={() => setOpen(true)}>
          Choose trackers
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent title="What do you want your days to hold?" description="Pick three to six. You can change them any time." className="w-[min(94vw,40rem)]">
            <TrackerPicker
              initial={DEFAULT_TEMPLATE_IDS}
              submit="Make Today mine"
              onDone={(ids) => {
                choose(ids);
                setOpen(false);
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </Card>
  );
}
