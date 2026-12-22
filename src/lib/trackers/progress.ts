import { addDays, getDay } from "date-fns";
import { dayKey, fromKey } from "../dates";
import { categoryProgress, HARMONY_BONUS, lifeBasics, statsFor, type DayStats } from "../progress";
import type { ActivityLog, ActivityType, Area, Goals, SceneEffect, Tracker, TrackerEntry } from "../types";
import { clamp, compareIds } from "../utils";
import { defaultTrackers, isCore, templateFor, type CoreId } from "./library";
import { AREA_ORDER, AREAS } from "./meta";

export type TrackerCtx = { logs: ActivityLog[]; entries: TrackerEntry[]; goals: Goals };

/* ------------------------------------------------------------------ */
/* Which trackers are in play                                          */
/* ------------------------------------------------------------------ */

export const byPosition = (a: Tracker, b: Tracker) => a.position - b.position || compareIds(a.id, b.id);

/** Someone who has never chosen trackers gets the original three, so their Today looks as it did. */
export function effectiveTrackers(trackers: Tracker[]): Tracker[] {
  return trackers.length ? trackers : defaultTrackers();
}

/** Trackers in someone's list, paused ones included, in their order. Core cards aren't trackers. */
export function listedTrackers(trackers: Tracker[]): Tracker[] {
  return effectiveTrackers(trackers)
    .filter((t) => !t.archived && !isCore(t))
    .sort(byPosition);
}

/** Trackers in play: listed and not paused. These are the ones on Today and in Harmony. */
export function activeTrackers(trackers: Tracker[]): Tracker[] {
  return listedTrackers(trackers).filter((t) => !t.paused);
}

export function coreVisible(trackers: Tracker[], id: CoreId) {
  return trackers.find((t) => t.id === id)?.onDashboard ?? true;
}

/** The active tracker that counts a given kind of activity log, if any. */
export function linkedTracker(trackers: Tracker[], type: ActivityType) {
  return activeTrackers(trackers).find((t) => templateFor(t)?.link?.types.includes(type));
}

/* ------------------------------------------------------------------ */
/* Dates                                                                */
/* ------------------------------------------------------------------ */

export const weekdayOf = (date: string) => getDay(fromKey(date));

/** Monday up to and including `date`. */
export function weekDates(date: string): string[] {
  const d = fromKey(date);
  const offset = (getDay(d) + 6) % 7;
  return Array.from({ length: offset + 1 }, (_, i) => dayKey(addDays(d, i - offset)));
}

export const isDue = (t: Tracker, date: string) => t.frequency !== "days" || t.days.includes(weekdayOf(date));

/* ------------------------------------------------------------------ */
/* One tracker, one day                                                 */
/* ------------------------------------------------------------------ */

/** Linked trackers use the daily goal from Settings, so there's one number to change. */
export function trackerTarget(t: Tracker, goals: Goals): number | null {
  const goal = templateFor(t)?.link?.goal;
  if (goal) return goals[goal];
  return t.target ?? null;
}

function linkedAmount(types: ActivityType[], logs: ActivityLog[], dates: Set<string>) {
  let n = 0;
  for (const l of logs) {
    if (!dates.has(l.date) || !types.includes(l.type)) continue;
    if (l.type === "reading") n += (l.value ?? 0) + (l.minutes ?? 0) / 2;
    else if (l.type === "ship") n += 1;
    else n += l.minutes ?? 0;
  }
  return n;
}

export type TrackerDay = {
  /** The day's amount, or the week's so far for weekly trackers. All-time for progress trackers. */
  value: number;
  target: number | null;
  /** 0–1: how full the ring is. */
  progress: number;
  /** 0–1: what the day adds to the balance. Progress trackers count showing up, not the total. */
  score: number;
  /** Something was logged on this date. */
  touched: boolean;
  /** Scheduled on this date (always, unless it runs on chosen weekdays). */
  due: boolean;
  /** The latest entry in the period, for numbers, scales and notes. */
  last?: TrackerEntry;
  /** Entries in the period, for lists and notes. */
  items: TrackerEntry[];
};

const byCreated = (a: TrackerEntry, b: TrackerEntry) => a.createdAt - b.createdAt || compareIds(a.id, b.id);
const sumOf = (list: TrackerEntry[]) => list.reduce((n, e) => n + (e.value ?? 1), 0);

export function trackerDay(t: Tracker, ctx: TrackerCtx, date: string): TrackerDay {
  const due = isDue(t, date);
  const target = trackerTarget(t, ctx.goals);
  const weekly = t.frequency === "weekly";
  const dates = new Set(weekly ? weekDates(date) : [date]);

  const link = templateFor(t)?.link;
  if (link) {
    const value = linkedAmount(link.types, ctx.logs, dates);
    const today = weekly ? linkedAmount(link.types, ctx.logs, new Set([date])) : value;
    const progress = target ? clamp(value / target) : value > 0 ? 1 : 0;
    return { value, target, progress, score: progress, touched: today > 0, due, items: [] };
  }

  const mine = ctx.entries.filter((e) => e.trackerId === t.id);
  const items = mine.filter((e) => dates.has(e.date)).sort(byCreated);
  const touched = items.some((e) => e.date === date);
  const last = items.at(-1);
  const days = new Set(items.map((e) => e.date)).size;
  // Weekly check-ins (checks, scales, notes) count days, toward a number of days.
  const perWeek = (n: number) => clamp(n / (target ?? 1));

  let value: number;
  let progress: number;
  let score: number | undefined;
  switch (t.type) {
    case "check":
      value = weekly ? days : touched ? 1 : 0;
      progress = weekly ? perWeek(days) : value;
      break;
    case "counter":
    case "timer":
      value = sumOf(items);
      progress = target ? clamp(value / target) : value > 0 ? 1 : 0;
      break;
    case "number": {
      value = t.combine === "sum" ? sumOf(items) : (last?.value ?? 0);
      if (!items.length) progress = 0;
      else if (!target) progress = 1;
      else if (t.under) progress = value <= target ? 1 : clamp(target / value);
      else progress = clamp(value / target);
      break;
    }
    case "scale":
      value = last?.value ?? 0;
      progress = weekly ? perWeek(days) : touched ? 1 : 0;
      break;
    case "progress":
      value = sumOf(mine.filter((e) => e.date <= date));
      progress = target ? clamp(value / target) : 0;
      score = (weekly ? days > 0 : touched) ? 1 : 0;
      break;
    case "list":
      value = items.length;
      progress = target ? clamp(value / target) : value > 0 ? 1 : 0;
      break;
    case "note":
      value = items.length;
      progress = weekly ? perWeek(days) : touched ? 1 : 0;
      break;
  }
  return { value, target, progress, score: score ?? progress, touched, due, last, items };
}

/** XP for a new entry: the tracker's XP, in proportion to how much nearer the goal it brings the day (or week). */
export function entryXp(t: Tracker, ctx: TrackerCtx, entry: Pick<TrackerEntry, "date" | "value" | "text">) {
  if (!t.xp) return 0;
  const before = trackerDay(t, ctx, entry.date).score;
  const probe: TrackerEntry = { id: "~probe", trackerId: t.id, xp: 0, createdAt: Number.MAX_SAFE_INTEGER, ...entry };
  const after = trackerDay(t, { ...ctx, entries: [...ctx.entries, probe] }, entry.date).score;
  return Math.round(t.xp * Math.max(0, after - before));
}

/* ------------------------------------------------------------------ */
/* Areas and harmony                                                    */
/* ------------------------------------------------------------------ */

/** Walks count toward Health once someone tracks walking there (even while paused), and toward Life otherwise. */
export const walkInHealth = (trackers: Tracker[]) => listedTrackers(trackers).some((t) => t.templateId === "walk");

export function areaOfActivity(type: ActivityType, walkHealth: boolean): Area {
  switch (type) {
    case "guitar":
    case "singing":
      return "music";
    case "coding":
    case "ship":
      return "code";
    case "reading":
      return "reading";
    case "walk":
      return walkHealth ? "health" : "life";
    default:
      return "life";
  }
}

function areasOf(list: Tracker[]): Area[] {
  const set = new Set<Area>(["life"]);
  for (const t of list) set.add(t.area);
  return AREA_ORDER.filter((a) => set.has(a));
}

/** Life is always one of them; every other area comes from the trackers in play. */
export const enabledAreas = (trackers: Tracker[]) => areasOf(activeTrackers(trackers));

/** Harmony asks for three areas, or all of them when someone tracks fewer. One area alone can't balance. */
export const harmonyNeed = (areaCount: number) => (areaCount >= 2 ? Math.min(3, areaCount) : Infinity);

/** Every area touched, per day, in one pass. */
export function touchedByDay(ctx: TrackerCtx, trackers: Tracker[]) {
  const walkHealth = walkInHealth(trackers);
  const areaOf = new Map(effectiveTrackers(trackers).map((t) => [t.id, t.area]));
  const days = new Map<string, Set<Area>>();
  const add = (date: string, area: Area | undefined) => {
    if (!area) return;
    if (!days.has(date)) days.set(date, new Set());
    days.get(date)!.add(area);
  };
  for (const l of ctx.logs) add(l.date, areaOfActivity(l.type, walkHealth));
  for (const e of ctx.entries) add(e.date, areaOf.get(e.trackerId));
  return days;
}

export function lifeProgress(stats: DayStats, goals: Goals, walkHealth: boolean) {
  if (!walkHealth) return categoryProgress(stats, goals).life;
  const b = lifeBasics(stats, goals);
  return clamp((b.sleep + b.water + b.checkIn + stats.little * 0.5) / 3);
}

export type HarmonyDay = {
  areas: Area[];
  touched: Area[];
  need: number;
  harmony: boolean;
  /** 0–1 per area, for the circles. */
  progress: Partial<Record<Area, number>>;
};

export function harmonyFor(ctx: TrackerCtx, trackers: Tracker[], date: string): HarmonyDay {
  const areas = enabledAreas(trackers);
  const touchedSet = touchedByDay({ ...ctx, logs: ctx.logs.filter((l) => l.date === date), entries: ctx.entries.filter((e) => e.date === date) }, trackers).get(date);
  const touched = areas.filter((a) => touchedSet?.has(a));
  const need = harmonyNeed(areas.length);
  const walkHealth = walkInHealth(trackers);
  const stats = statsFor(ctx.logs, date);
  const active = activeTrackers(trackers);
  const progress: Partial<Record<Area, number>> = {};
  for (const area of areas) {
    const days = active.filter((t) => t.area === area).map((t) => trackerDay(t, ctx, date));
    const due = days.filter((d) => d.due);
    const scores = (due.length ? due : days).map((d) => d.score);
    // Life's basics (sleep, water, check-in) count as one more score beside its trackers.
    if (area === "life") scores.push(lifeProgress(stats, ctx.goals, walkHealth));
    progress[area] = scores.length ? scores.reduce((n, x) => n + x, 0) / scores.length : 0;
  }
  return { areas, touched, need, harmony: touched.length >= need, progress };
}

export function dayHarmony(ctx: TrackerCtx, trackers: Tracker[], date: string) {
  const areas = enabledAreas(trackers);
  const touched = touchedByDay(ctx, trackers).get(date);
  return countIn(areas, touched) >= harmonyNeed(areas.length);
}

const countIn = (areas: Area[], touched: Set<Area> | undefined) => (touched ? areas.filter((a) => touched.has(a)).length : 0);

/**
 * Whether a day earned the harmony bonus, for XP and history. A day counts if
 * it balanced across the areas in play, or across them with paused trackers
 * counted too, so pausing a tracker never takes back a bonus.
 */
function balancedDay(trackers: Tracker[]) {
  const rules = [areasOf(activeTrackers(trackers)), areasOf(listedTrackers(trackers))].map((areas) => ({ areas, need: harmonyNeed(areas.length) }));
  return (touched: Set<Area> | undefined) => rules.some((r) => countIn(r.areas, touched) >= r.need);
}

/** All XP ever earned: logs, tracker entries, and the harmony bonus for each balanced day. */
export function totalXp(ctx: TrackerCtx, trackers: Tracker[]) {
  let xp = 0;
  for (const l of ctx.logs) xp += l.xp;
  for (const e of ctx.entries) xp += e.xp;
  const balanced = balancedDay(trackers);
  for (const touched of touchedByDay(ctx, trackers).values()) if (balanced(touched)) xp += HARMONY_BONUS;
  return xp;
}

export function harmonyDays(ctx: TrackerCtx, trackers: Tracker[], dates: string[]) {
  const balanced = balancedDay(trackers);
  const byDay = touchedByDay(ctx, trackers);
  return dates.filter((d) => balanced(byDay.get(d))).length;
}

/** The meadow effect for a log: the linked tracker's choice, or its area's. */
export function effectForActivity(type: ActivityType, trackers: Tracker[]): { area: Area; effect: SceneEffect } {
  const area = areaOfActivity(type, walkInHealth(trackers));
  return { area, effect: linkedTracker(trackers, type)?.effect ?? AREAS[area].effect };
}

/**
 * Days in a row it was done, counting only the days it was due. Today only
 * counts once it's done, so a streak isn't broken before the day is over.
 * Weekly trackers count weeks that reached their goal.
 */
export function streakOf(t: Tracker, ctx: TrackerCtx, date: string, limit = 365) {
  let n = 0;
  if (t.frequency === "weekly") {
    let d = fromKey(date);
    if (trackerDay(t, ctx, date).progress >= 1) n++;
    for (let i = 0; i < limit / 7; i++) {
      d = addDays(d, -7);
      if (trackerDay(t, ctx, dayKey(d)).progress >= 1) n++;
      else break;
    }
    return n;
  }
  for (let i = 0; i < limit; i++) {
    const key = dayKey(addDays(fromKey(date), -i));
    if (!isDue(t, key)) continue;
    const day = trackerDay(t, ctx, key);
    if (day.touched) n++;
    else if (i > 0) break;
  }
  return n;
}
