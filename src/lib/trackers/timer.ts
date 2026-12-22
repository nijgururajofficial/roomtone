import type { LucideIcon } from "lucide-react";
import { CATEGORY_META, TIMER_META } from "../categories";
import type { PracticeKind, Timer, Tracker } from "../types";
import { libraryTrackerId } from "./library";
import { TINTS, trackerIcon } from "./meta";
import { effectiveTrackers } from "./progress";

export type TimerLook = { label: string; href: string; color: string; tint: string; ink: string; icon: LucideIcon };

const PRACTICE_HREF: Record<PracticeKind, string> = { guitar: "/music", singing: "/music", coding: "/code", reading: "/reading" };
const PRACTICE_ICON: Record<PracticeKind, string> = { guitar: "guitar", singing: "mic", coding: "code", reading: "book" };
const PRACTICE_TEMPLATE: Record<PracticeKind, string> = { guitar: "guitar", singing: "singing", coding: "deep-work", reading: "books" };

/** How to show a running timer: a practice timer, or a tracker's. */
export function timerLook(timer: Pick<Timer, "kind" | "trackerId" | "label">, trackers: Tracker[]): TimerLook {
  if (timer.kind === "tracker") {
    const t = effectiveTrackers(trackers).find((x) => x.id === timer.trackerId);
    const tint = TINTS[t?.tint ?? "lavender"];
    return {
      label: t?.name ?? timer.label ?? "Timer",
      href: t ? `/trackers/${t.id}` : "/trackers",
      color: tint.color,
      tint: tint.tint,
      ink: tint.ink,
      icon: trackerIcon(t?.icon ?? "target"),
    };
  }
  const kind = timer.kind;
  const meta = TIMER_META[kind];
  const c = CATEGORY_META[meta.category];
  // Wear the linked tracker's name if someone renamed it.
  const linked = trackers.find((t) => t.id === libraryTrackerId(PRACTICE_TEMPLATE[kind]));
  return {
    label: linked?.name ?? meta.label,
    href: PRACTICE_HREF[kind],
    color: c.color,
    tint: c.tint,
    ink: c.ink,
    icon: trackerIcon(PRACTICE_ICON[kind]),
  };
}
