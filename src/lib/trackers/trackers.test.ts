import { describe, expect, it } from "vitest";
import { DEFAULT_GOALS } from "../seed";
import type { ActivityLog, Tracker, TrackerEntry } from "../types";
import { amount } from "./describe";
import { suggestedIcons } from "./meta";
import { chooseFromLibrary, coreRow, defaultTrackers, LIBRARY, trackerFromTemplate } from "./library";
import {
  activeTrackers,
  coreVisible,
  dayHarmony,
  enabledAreas,
  entryXp,
  harmonyFor,
  harmonyNeed,
  isDue,
  listedTrackers,
  streakOf,
  totalXp,
  trackerDay,
  weekDates,
  type TrackerCtx,
} from "./progress";

const DAY = "2026-12-22"; // a Tuesday
const tpl = (id: string) => LIBRARY.find((t) => t.id === id)!;
const lib = (id: string, patch: Partial<Tracker> = {}) => ({ ...trackerFromTemplate(tpl(id), 0), ...patch });

function custom(patch: Partial<Tracker>): Tracker {
  return {
    id: "c1",
    name: "Custom",
    icon: "star",
    tint: "butter",
    area: "custom",
    type: "check",
    frequency: "daily",
    days: [],
    onDashboard: true,
    xp: 20,
    effect: "stars",
    position: 0,
    paused: false,
    archived: false,
    createdAt: 0,
    ...patch,
  };
}

let n = 0;
const entry = (trackerId: string, date: string, value?: number, text?: string): TrackerEntry => ({
  id: `e${n++}`,
  trackerId,
  date,
  value,
  text,
  xp: 0,
  createdAt: n,
});
const log = (type: ActivityLog["type"], date: string, extra: Partial<ActivityLog> = {}): ActivityLog => ({
  id: `l${n++}`,
  category: "life",
  type,
  date,
  xp: 0,
  createdAt: n,
  ...extra,
});
const ctx = (entries: TrackerEntry[] = [], logs: ActivityLog[] = []): TrackerCtx => ({ entries, logs, goals: DEFAULT_GOALS });

describe("which trackers are in play", () => {
  it("gives someone who never chose trackers the original three", () => {
    expect(activeTrackers([]).map((t) => t.templateId)).toEqual(["guitar", "deep-work", "books"]);
  });

  it("leaves out removed trackers and core cards", () => {
    const list = [lib("walk", { position: 1 }), lib("plants", { archived: true }), coreRow("core-journal", false, 0)];
    expect(activeTrackers(list).map((t) => t.templateId)).toEqual(["walk"]);
    expect(coreVisible(list, "core-journal")).toBe(false);
    expect(coreVisible(list, "core-life")).toBe(true);
  });
});

describe("trackerDay", () => {
  it("weeks start on Monday", () => {
    expect(weekDates(DAY)).toEqual(["2026-12-21", "2026-12-22"]);
  });

  it("only runs chosen-day trackers on their days", () => {
    const plants = lib("plants"); // Sunday and Wednesday
    expect(isDue(plants, DAY)).toBe(false);
    expect(isDue(plants, "2026-12-23")).toBe(true);
  });

  it("checks: done today, or days done this week toward a weekly target", () => {
    const daily = custom({ type: "check" });
    expect(trackerDay(daily, ctx([entry("c1", DAY, 1)]), DAY).progress).toBe(1);
    const weekly = lib("call-family"); // twice a week
    const week = ctx([entry(weekly.id, "2026-12-21", 1)]);
    expect(trackerDay(weekly, week, DAY)).toMatchObject({ value: 1, progress: 0.5, touched: false });
  });

  it("counters and timers add up toward the target", () => {
    const water = custom({ type: "counter", target: 8 });
    const day = trackerDay(water, ctx([entry("c1", DAY, 1), entry("c1", DAY, 1), entry("c1", "2026-12-21", 5)]), DAY);
    expect(day).toMatchObject({ value: 2, progress: 0.25, touched: true });
  });

  it("numbers keep the latest value or add them up, and can aim to stay under", () => {
    const weight = custom({ type: "number", combine: "last" });
    expect(trackerDay(weight, ctx([entry("c1", DAY, 70), entry("c1", DAY, 69.5)]), DAY).value).toBe(69.5);
    const spend = custom({ type: "number", combine: "sum" });
    expect(trackerDay(spend, ctx([entry("c1", DAY, 12), entry("c1", DAY, 8)]), DAY).value).toBe(20);
    const screen = lib("screen-time"); // under 3 hours
    expect(trackerDay(screen, ctx([entry(screen.id, DAY, 2)]), DAY).progress).toBe(1);
    expect(trackerDay(screen, ctx([entry(screen.id, DAY, 6)]), DAY).progress).toBe(0.5);
    expect(trackerDay(screen, ctx(), DAY).progress).toBe(0);
  });

  it("scales keep the latest rating", () => {
    const mood = custom({ type: "scale" });
    expect(trackerDay(mood, ctx([entry("c1", DAY, 2), entry("c1", DAY, 4)]), DAY)).toMatchObject({ value: 4, progress: 1 });
  });

  it("progress fills toward an all-time total, while the day counts showing up", () => {
    const course = custom({ type: "progress", target: 20 });
    const day = trackerDay(course, ctx([entry("c1", "2026-12-01", 5), entry("c1", DAY, 3)]), DAY);
    expect(day).toMatchObject({ value: 8, progress: 0.4, score: 1 });
    expect(trackerDay(course, ctx([entry("c1", "2026-12-01", 5)]), DAY).score).toBe(0);
  });

  it("lists and notes collect the day's items", () => {
    const ideas = custom({ type: "list" });
    const day = trackerDay(ideas, ctx([entry("c1", DAY, undefined, "a"), entry("c1", DAY, undefined, "b")]), DAY);
    expect(day.items.map((e) => e.text)).toEqual(["a", "b"]);
    expect(day.progress).toBe(1);
  });

  it("linked trackers read the activity logs and the goal in Settings", () => {
    const guitar = lib("guitar");
    const day = trackerDay(guitar, ctx([], [log("guitar", DAY, { minutes: 15 }), log("singing", DAY, { minutes: 10 })]), DAY);
    expect(day).toMatchObject({ value: 15, target: DEFAULT_GOALS.guitarMin, progress: 0.5 });
  });
});

describe("entryXp", () => {
  it("pays in proportion to the way toward the goal, and nothing past it", () => {
    const water = custom({ type: "counter", target: 4, xp: 20 });
    expect(entryXp(water, ctx(), { date: DAY, value: 1 })).toBe(5);
    const full = ctx([1, 2, 3, 4].map(() => entry("c1", DAY, 1)));
    expect(entryXp(water, full, { date: DAY, value: 1 })).toBe(0);
  });

  it("gives a check its full XP once a day", () => {
    const meditate = custom({ type: "check", xp: 20 });
    expect(entryXp(meditate, ctx(), { date: DAY, value: 1 })).toBe(20);
  });
});

describe("harmony", () => {
  it("balances across the areas someone tracks, always including Life", () => {
    expect(enabledAreas([lib("guitar"), lib("workout")])).toEqual(["music", "life", "health"]);
    expect(harmonyNeed(1)).toBe(Infinity);
    expect(harmonyNeed(2)).toBe(2);
    expect(harmonyNeed(5)).toBe(3);
  });

  it("is reached when enough areas are touched", () => {
    const trackers = [lib("guitar"), lib("workout", { position: 1 })];
    const workout = trackers[1];
    const logs = [log("guitar", DAY, { minutes: 10 }), log("water", DAY, { value: 1 })];
    expect(dayHarmony(ctx([], logs), trackers, DAY)).toBe(false);
    const all = ctx([entry(workout.id, DAY, 20)], logs);
    expect(dayHarmony(all, trackers, DAY)).toBe(true);
    expect(harmonyFor(all, trackers, DAY)).toMatchObject({ touched: ["music", "life", "health"], need: 3, harmony: true });
  });

  it("counts walks toward Health once the Walk tracker is on", () => {
    const logs = [log("walk", DAY, { minutes: 20 })];
    expect(harmonyFor(ctx([], logs), defaultTrackers(), DAY).touched).toEqual(["life"]);
    expect(harmonyFor(ctx([], logs), [lib("walk")], DAY).touched).toEqual(["health"]);
  });

  it("adds tracker XP and each balanced day's bonus to the total", () => {
    const trackers = [lib("meditation")];
    const e = { ...entry(trackers[0].id, DAY, 10), xp: 20 };
    const logs = [{ ...log("water", DAY, { value: 1 }), xp: 2 }];
    // Two areas (health and life) both touched: harmony, +30.
    expect(totalXp(ctx([e], logs), trackers)).toBe(20 + 2 + 30);
  });
});

describe("chooseFromLibrary", () => {
  it("keeps the chosen library trackers in order and removes the rest, leaving custom ones alone", () => {
    const mine = custom({ id: "c1", position: 0 });
    const start = [...defaultTrackers(), mine, coreRow("core-harmony", false, 0)];
    const next = chooseFromLibrary(start, ["walk", "guitar", "nope"], 5);
    const active = activeTrackers(next);
    expect(active.map((t) => t.templateId ?? t.id)).toEqual(["walk", "guitar", "c1"]);
    expect(next.find((t) => t.templateId === "books")?.archived).toBe(true);
    expect(coreVisible(next, "core-harmony")).toBe(false);
  });
});

describe("streakOf", () => {
  it("counts due days in a row, skipping rest days and not breaking on an unfinished today", () => {
    const plants = lib("plants"); // Sunday and Wednesday
    // Wed 16, Sun 20 done; today is Tue 22 (not due).
    const c = ctx([entry(plants.id, "2026-12-16", 1), entry(plants.id, "2026-12-20", 1)]);
    expect(streakOf(plants, c, DAY)).toBe(2);
    const daily = custom({ type: "check" });
    const d = ctx([entry("c1", "2026-12-20", 1), entry("c1", "2026-12-21", 1)]);
    expect(streakOf(daily, d, DAY)).toBe(2);
    expect(streakOf(daily, ctx([entry("c1", "2026-12-20", 1)]), DAY)).toBe(0);
  });
});

describe("pausing", () => {
  const list = [lib("guitar"), lib("workout"), lib("deep-work", { paused: true })];

  it("keeps a paused tracker listed but out of play", () => {
    expect(listedTrackers(list)).toHaveLength(3);
    expect(activeTrackers(list).map((t) => t.templateId)).toEqual(expect.arrayContaining(["guitar", "workout"]));
    expect(activeTrackers(list)).toHaveLength(2);
    expect(enabledAreas(list)).not.toContain("code");
  });

  it("never takes back XP", () => {
    const log = (id: string, type: ActivityLog["type"], category: ActivityLog["category"]): ActivityLog => ({ id, type, category, date: DAY, minutes: 10, xp: 5, createdAt: 0 });
    const c = ctx([], [log("a", "guitar", "guitar"), log("b", "coding", "code"), log("c", "water", "life")]);
    const before = totalXp(c, list.map((t) => ({ ...t, paused: false })));
    for (const id of ["guitar", "workout", "deep-work"]) {
      expect(totalXp(c, list.map((t) => ({ ...t, paused: t.templateId === id })))).toBeGreaterThanOrEqual(before);
    }
  });
});

describe("suggestedIcons", () => {
  it("leads with the name, keeps the chosen icon, and stays short", () => {
    const icons = suggestedIcons("Drink water", "health", "plane");
    expect(icons[0]).toBe("droplet");
    expect(icons).toContain("plane");
    expect(icons.length).toBeLessThanOrEqual(10);
  });
});

describe("amount", () => {
  it("speaks in the tracker's unit, singular for one", () => {
    const water = custom({ type: "counter", unit: "glasses" });
    expect(amount(water, 1)).toBe("1 glass");
    expect(amount(water, 2.5)).toBe("2.5 glasses");
    expect(amount(custom({ type: "counter", unit: "pages" }), 1)).toBe("1 page");
    expect(amount(custom({ type: "number", unit: "km" }), 1)).toBe("1 km");
    expect(amount(custom({ type: "timer", unit: "min" }), 90)).toBe("1h 30m");
  });
});

describe("harmony progress", () => {
  it("blends Life's basics with Life trackers", () => {
    const call = lib("call-family"); // twice a week
    const day = harmonyFor(ctx([entry(call.id, DAY, 1)]), [call], DAY);
    expect(day.progress.life).toBeCloseTo(0.25); // basics 0, call family 0.5
  });
});
