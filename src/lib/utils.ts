import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * A short id that sorts by creation time: `song_` + 9 time characters + 6 random.
 * Sorting by id keeps lists in the order they were made, even after a sync.
 */
export function uid(prefix = "id") {
  const time = Date.now().toString(36).padStart(9, "0");
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 6)
      : Math.random().toString(36).slice(2, 8).padEnd(6, "0");
  return `${prefix}_${time}${rand}`;
}

const TIMED_ID = /^[a-z]+_([0-9a-z]{9})[0-9a-z]{6}$/;

/** Creation order for ids made by `uid`; older or hand-written ids (the demo's) come first. */
export function compareIds(a: string, b: string) {
  const ka = TIMED_ID.exec(a)?.[1] ?? "";
  const kb = TIMED_ID.exec(b)?.[1] ?? "";
  if (ka !== kb) return ka < kb ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

/** Deterministic pseudo-random generator, so the scene and seed data never jump between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatMinutes(min: number) {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
