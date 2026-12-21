import { addDays, format, parseISO, subDays } from "date-fns";

export const dayKey = (d: Date = new Date()) => format(d, "yyyy-MM-dd");
export const fromKey = (key: string) => parseISO(key);
export const daysAgo = (n: number, from: Date = new Date()) => dayKey(subDays(from, n));
export const daysAhead = (n: number, from: Date = new Date()) => dayKey(addDays(from, n));

/** The last `n` day keys, oldest first, ending today. */
export function lastNDays(n: number, from: Date = new Date()) {
  return Array.from({ length: n }, (_, i) => daysAgo(n - 1 - i, from));
}

export type TimeOfDay = "morning" | "afternoon" | "golden" | "night";

/**
 * A rough sunset for mid-northern latitudes, good enough to make the scene
 * follow the seasons without asking for location.
 */
export function approxSunset(d: Date = new Date()) {
  const start = new Date(d.getFullYear(), 0, 0);
  const doy = Math.floor((d.getTime() - start.getTime()) / 86_400_000);
  const hours = 18.2 + 1.55 * Math.sin((2 * Math.PI * (doy - 80)) / 365);
  const s = new Date(d);
  s.setHours(Math.floor(hours), Math.round((hours % 1) * 60), 0, 0);
  return s;
}

export function timeOfDay(d: Date = new Date()): TimeOfDay {
  const sunset = approxSunset(d);
  const h = d.getHours() + d.getMinutes() / 60;
  const set = sunset.getHours() + sunset.getMinutes() / 60;
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < set - 1.25) return "afternoon";
  if (h >= set - 1.25 && h < set + 0.5) return "golden";
  return "night";
}

export function greeting(t: TimeOfDay) {
  switch (t) {
    case "morning":
      return "Good morning";
    case "afternoon":
      return "Good afternoon";
    case "golden":
      return "Good evening";
    case "night":
      return "Good evening";
  }
}

export function bedtimeToday(bedtime: string, d: Date = new Date()) {
  const [h, m] = bedtime.split(":").map(Number);
  const b = new Date(d);
  b.setHours(h, m, 0, 0);
  if (b.getTime() < d.getTime() - 6 * 3_600_000) b.setDate(b.getDate() + 1);
  return b;
}
