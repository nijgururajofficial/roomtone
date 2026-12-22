import { formatMinutes, plural } from "../utils";
import type { Tracker } from "../types";
import { isDue, type TrackerDay } from "./progress";
import { WEEKDAY_ORDER, WEEKDAYS } from "./meta";
import { fromKey } from "../dates";
import { addDays, getDay } from "date-fns";

export const SCALE_WORDS = ["", "Low", "Meh", "Okay", "Good", "Great"] as const;

const trim = (n: number) => (Number.isInteger(n) ? `${n}` : n.toFixed(1).replace(/\.0$/, ""));

/** "glasses" → "glass", "pages" → "page": good enough for the units people type. */
export function singular(unit: string) {
  if (/(ss|sh|ch|x)es$/.test(unit)) return unit.slice(0, -2);
  if (/[^s]s$/.test(unit)) return unit.slice(0, -1);
  return unit;
}

/** An amount in the tracker's own words: "25 min", "12 pages", "1 glass". */
export function amount(t: Pick<Tracker, "type" | "unit">, n: number) {
  if (t.type === "timer") return formatMinutes(Math.round(n));
  if (!t.unit) return trim(n);
  return `${trim(n)} ${n === 1 ? singular(t.unit) : t.unit}`;
}

/** The weekdays a tracker runs on, Monday first: "Mon, Wed, Fri". */
export function daysLabel(days: number[]) {
  if (days.length === 7) return "Every day";
  return WEEKDAY_ORDER.filter((d) => days.includes(d))
    .map((d) => WEEKDAYS[d])
    .join(", ");
}

export function nextDue(t: Tracker, date: string) {
  if (t.frequency !== "days" || !t.days.length) return null;
  const d = fromKey(date);
  for (let i = 1; i <= 7; i++) {
    const next = addDays(d, i);
    if (t.days.includes(getDay(next))) return i === 1 ? "tomorrow" : WEEKDAYS[getDay(next)];
  }
  return null;
}

/** One line under the name: where today stands. */
export function daySummary(t: Tracker, day: TrackerDay, date: string): string {
  const weekly = t.frequency === "weekly";
  const span = weekly ? " this week" : "";
  if (!day.due && !day.touched) {
    const next = nextDue(t, date);
    return next ? `Resting today, next ${next}` : "Resting today";
  }
  switch (t.type) {
    case "check":
      if (weekly) return `${day.value} of ${day.target ?? 1}${span}`;
      return day.touched ? "Done today" : "Not yet today";
    case "counter":
    case "timer":
      if (day.target) return `${t.type === "timer" ? amount(t, day.value) : trim(day.value)} of ${amount(t, day.target)}${span}`;
      return day.value ? `${amount(t, day.value)}${weekly ? span : " today"}` : `Nothing yet${weekly ? span : " today"}`;
    case "number": {
      if (!day.items.length) return t.under && day.target ? `Aim for under ${amount(t, day.target)}` : "Nothing logged yet";
      const goal = day.target ? (t.under ? ` · under ${amount(t, day.target)}` : ` of ${amount(t, day.target)}`) : "";
      return `${amount(t, day.value)}${goal}`;
    }
    case "scale":
      if (weekly) return `${plural(day.value ? day.items.length : 0, "rating")}${span}`;
      return day.last?.value ? `${SCALE_WORDS[day.last.value]} today · ${day.last.value} of 5` : "How is it today?";
    case "progress":
      return day.target ? `${trim(day.value)} of ${amount(t, day.target)}` : amount(t, day.value);
    case "list":
      return day.value ? `${plural(day.value, "item")} added${weekly ? span : " today"}` : `Nothing added${weekly ? span : " today"}`;
    case "note":
      return day.last?.text ? `“${day.last.text}”` : "Write a line";
  }
}

/** What sits in the middle of the ring. */
export function ringText(t: Tracker, day: TrackerDay) {
  if (t.type === "scale" && day.last?.value) return `${day.last.value}/5`;
  if (t.type === "number" && day.items.length && !day.target) return trim(day.value);
  if ((t.type === "list" || t.type === "note") && !day.target) return `${day.value}`;
  if (t.type === "check" && t.frequency !== "weekly") return day.touched ? "Done" : "—";
  return `${Math.round(day.progress * 100)}%`;
}

export function isOverdue(t: Tracker, day: TrackerDay, date: string, now: Date) {
  if (!t.reminder || day.progress >= 1 || !isDue(t, date)) return false;
  const [h, m] = t.reminder.split(":").map(Number);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}

/** "Every day", "Twice a week", "Mon, Wed, Fri". */
export function frequencyLabel(t: Pick<Tracker, "frequency" | "days" | "target" | "type">) {
  if (t.frequency === "days") return daysLabel(t.days) || "No days chosen";
  if (t.frequency === "weekly") {
    const n = t.type === "check" || t.type === "scale" || t.type === "note" ? (t.target ?? 1) : null;
    if (n === null) return "Each week";
    return n === 1 ? "Once a week" : n === 2 ? "Twice a week" : `${n} times a week`;
  }
  return "Every day";
}
