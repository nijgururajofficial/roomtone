import type { ActivityLog, ActivityType, Category, DailyCheckIn, Goals } from "./types";
import { clamp } from "./utils";
import { lastNDays } from "./dates";

export const HARMONY_BONUS = 30;

export type DayStats = {
  guitarMin: number;
  singingMin: number;
  codeMin: number;
  shipped: number;
  pages: number;
  readMin: number;
  sleep: number | null;
  water: number;
  walkMin: number;
  checkedIn: boolean;
  little: number;
  xp: number;
};

export function emptyStats(): DayStats {
  return {
    guitarMin: 0,
    singingMin: 0,
    codeMin: 0,
    shipped: 0,
    pages: 0,
    readMin: 0,
    sleep: null,
    water: 0,
    walkMin: 0,
    checkedIn: false,
    little: 0,
    xp: 0,
  };
}

export function statsFor(logs: ActivityLog[], date: string): DayStats {
  const s = emptyStats();
  for (const l of logs) {
    if (l.date !== date) continue;
    s.xp += l.xp;
    switch (l.type) {
      case "guitar":
        s.guitarMin += l.minutes ?? 0;
        break;
      case "singing":
        s.singingMin += l.minutes ?? 0;
        break;
      case "coding":
        s.codeMin += l.minutes ?? 0;
        break;
      case "ship":
        s.shipped += 1;
        break;
      case "reading":
        s.pages += l.value ?? 0;
        s.readMin += l.minutes ?? 0;
        break;
      case "sleep":
        s.sleep = (s.sleep ?? 0) + (l.value ?? 0);
        break;
      case "water":
        s.water += l.value ?? 1;
        break;
      case "walk":
        s.walkMin += l.minutes ?? 0;
        break;
      case "mood":
        s.checkedIn = true;
        break;
      case "little":
        s.little += 1;
        break;
    }
  }
  return s;
}

/** Reading counts pages, and roughly two minutes of reading as one page. */
export const readingUnits = (s: DayStats) => s.pages + s.readMin / 2;

export function lifeBasics(s: DayStats, g: Goals) {
  return {
    sleep: s.sleep == null ? 0 : clamp(s.sleep / g.sleepHours),
    water: clamp(s.water / g.water),
    walk: clamp(s.walkMin / g.walkMin),
    checkIn: s.checkedIn ? 1 : 0,
  };
}

export function categoryProgress(s: DayStats, g: Goals): Record<Category, number> {
  const b = lifeBasics(s, g);
  return {
    guitar: clamp((s.guitarMin + s.singingMin) / g.guitarMin),
    code: clamp(s.codeMin / g.codeMin + s.shipped * 0.1),
    reading: clamp(readingUnits(s) / g.pages),
    life: clamp((b.sleep + b.water + b.walk + b.checkIn + s.little * 0.5) / 4),
  };
}

export function touchedCategories(s: DayStats): Category[] {
  const out: Category[] = [];
  if (s.guitarMin + s.singingMin > 0) out.push("guitar");
  if (s.codeMin > 0 || s.shipped > 0) out.push("code");
  if (s.pages > 0 || s.readMin > 0) out.push("reading");
  if (s.sleep != null || s.water > 0 || s.walkMin > 0 || s.checkedIn || s.little > 0) out.push("life");
  return out;
}

export const hasHarmony = (s: DayStats) => touchedCategories(s).length >= 3;

/**
 * XP for a new log, given what has already been logged that day.
 * Time beyond twice the daily goal earns half, so balance beats grinding.
 */
export function xpFor(
  input: { type: ActivityType; minutes?: number; value?: number },
  today: DayStats,
  g: Goals,
): number {
  const m = Math.max(0, input.minutes ?? 0);
  const halfAfter = (already: number, cap: number, amount: number) => {
    const full = Math.max(0, Math.min(amount, cap - already));
    return Math.round(full + (amount - full) * 0.5);
  };
  switch (input.type) {
    case "guitar":
    case "singing":
      return halfAfter(today.guitarMin + today.singingMin, g.guitarMin * 2, m);
    case "coding":
      return halfAfter(today.codeMin, g.codeMin * 2, m);
    case "ship":
      return 25;
    case "reading": {
      const pages = input.value ?? 0;
      const fromMinutes = Math.floor(m / 5) * 2;
      return halfAfter(readingUnits(today), g.pages * 2, pages) + fromMinutes;
    }
    case "sleep":
      return (input.value ?? 0) >= g.sleepHours ? 20 : 12;
    case "water": {
      const left = Math.max(0, g.water - today.water);
      return Math.min(left, input.value ?? 1) * 2;
    }
    case "walk":
      return today.walkMin + m >= g.walkMin && today.walkMin < g.walkMin ? 15 : Math.round(m / 4);
    case "mood":
      return today.checkedIn ? 0 : 10;
    case "little":
      return 5;
  }
}

export function totalXp(logs: ActivityLog[]) {
  let xp = 0;
  const days = new Set<string>();
  for (const l of logs) {
    xp += l.xp;
    days.add(l.date);
  }
  for (const d of days) if (hasHarmony(statsFor(logs, d))) xp += HARMONY_BONUS;
  return xp;
}

/** Level L begins at 50·L·(L−1) XP, so each level asks a little more than the last. */
const levelStart = (l: number) => 50 * l * (l - 1);

export function levelFor(xp: number) {
  let level = 1;
  while (xp >= levelStart(level + 1)) level++;
  const start = levelStart(level);
  const span = levelStart(level + 1) - start;
  const into = xp - start;
  return { level, into, toNext: span - into, ratio: into / span };
}

/** Category progress per day for the last n days, oldest first. */
export function rhythm(logs: ActivityLog[], g: Goals, n = 7, from = new Date()) {
  return lastNDays(n, from).map((date) => ({ date, ...categoryProgress(statsFor(logs, date), g) }));
}

export function daysTouched(logs: ActivityLog[], category: Category, n = 7, from = new Date()) {
  return lastNDays(n, from).filter((d) => touchedCategories(statsFor(logs, d)).includes(category)).length;
}

export function checkInFor(checkIns: DailyCheckIn[], date: string) {
  return checkIns.find((c) => c.date === date);
}
