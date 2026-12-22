import { TYPE_CATEGORY } from "./categories";
import { daysAgo, dayKey } from "./dates";
import { emptyStats, statsFor, xpFor } from "./progress";
import { templateById, trackerFromTemplate } from "./trackers/library";
import { entryXp, weekdayOf } from "./trackers/progress";
import type { ActivityLog, ActivityType, Goals, PersistedState, Tracker, TrackerEntry } from "./types";
import { mulberry32 } from "./utils";

export const SCHEMA_VERSION = 1;

export const DEFAULT_GOALS: Goals = {
  guitarMin: 30,
  codeMin: 180,
  pages: 20,
  sleepHours: 7.5,
  water: 6,
  walkMin: 20,
};

export const SINGING_EXERCISES = [
  { id: "breath", label: "Box breathing, four rounds" },
  { id: "lip", label: "Lip trills up and down" },
  { id: "hum", label: "Humming sirens" },
  { id: "scale", label: "Five-note scales on “nay”" },
  { id: "song", label: "One verse, slowly" },
];

export const SHUTDOWN_STEPS = [
  { id: "commit", label: "Commit or stash what's open" },
  { id: "next", label: "Write tomorrow's smallest next step" },
  { id: "tabs", label: "Close the tabs you won't need" },
  { id: "breathe", label: "Stand up, stretch, three slow breaths" },
];

export function buildSeed(now: Date = new Date()): PersistedState {
  const rand = mulberry32(20260520);
  const logs: ActivityLog[] = [];
  let n = 0;

  const push = (date: string, type: ActivityType, extra: { minutes?: number; value?: number; note?: string }) => {
    const before = statsFor(logs, date);
    const log: ActivityLog = {
      id: `seed_${n++}`,
      category: TYPE_CATEGORY[type],
      type,
      date,
      ...extra,
      xp: xpFor({ type, ...extra }, before ?? emptyStats(), DEFAULT_GOALS),
      createdAt: now.getTime() - n * 1000,
    };
    logs.push(log);
    return log;
  };

  // Thirteen gentle, imperfect days before today.
  for (let i = 13; i >= 1; i--) {
    const d = daysAgo(i, now);
    const r = () => rand();
    if (r() > 0.2) push(d, "guitar", { minutes: 10 + Math.round(r() * 30) });
    if (r() > 0.6) push(d, "singing", { minutes: 5 + Math.round(r() * 15) });
    if (r() > 0.25) push(d, "coding", { minutes: 45 + Math.round(r() * 150) });
    if (r() > 0.3) push(d, "reading", { value: 6 + Math.round(r() * 24) });
    push(d, "sleep", { value: Math.round((6 + r() * 2.5) * 2) / 2 });
    push(d, "water", { value: 3 + Math.round(r() * 4) });
    if (r() > 0.4) push(d, "walk", { minutes: 15 + Math.round(r() * 30) });
    if (r() > 0.35) push(d, "mood", { value: 3 + Math.round(r() * 2) });
  }

  // Today, mid-evening.
  const today = dayKey(now);
  const guitarToday = push(today, "guitar", { minutes: 18, note: "Fingerpicking, Travis pattern" });
  push(today, "coding", { minutes: 72 });
  push(today, "reading", { value: 15 });
  push(today, "sleep", { value: 7.5 });
  push(today, "water", { value: 3 });
  push(today, "little", { note: "Opened the windows" });

  const yesterday = daysAgo(1, now);
  const { trackers, trackerEntries } = demoTrackers(logs, now);

  return {
    version: SCHEMA_VERSION,
    settings: {
      name: "Maya",
      theme: "cream",
      scene: "auto",
      goals: DEFAULT_GOALS,
      bedtime: "23:00",
    },
    logs,
    tasks: [
      {
        id: "t1",
        title: "Practice fingerpicking",
        category: "guitar",
        minutes: 20,
        date: today,
        done: true,
        doneAt: now.getTime() - 3_600_000,
        logId: guitarToday.id,
      },
      { id: "t2", title: "Finish chapter 12", category: "reading", minutes: 25, date: today, done: false },
      { id: "t3", title: "Refactor sidebar icons", category: "code", minutes: 40, date: today, done: false },
      { id: "t4", title: "Water plants, make tea", category: "life", minutes: 10, date: today, done: false },
      { id: "t5", title: "Restring the acoustic", category: "guitar", minutes: 15, date: yesterday, done: true, doneAt: now.getTime() - 86_400_000 },
    ],
    songs: [
      { id: "s1", title: "Blackbird", artist: "The Beatles", status: "learning", progress: 35, toneNotes: "Warm fingerstyle" },
      { id: "s2", title: "Fast Car", artist: "Tracy Chapman", status: "learning", progress: 20 },
      { id: "s3", title: "Dust in the Wind", artist: "Kansas", status: "polishing", progress: 70, toneNotes: "Travis picking, capo 0" },
      { id: "s4", title: "Riptide", artist: "Vance Joy", status: "performable", progress: 100 },
      { id: "s5", title: "Hallelujah", artist: "Leonard Cohen", status: "performable", progress: 100, toneNotes: "Sing it low, capo 5" },
    ],
    tones: [
      {
        id: "tp1",
        name: "Warm fingerstyle",
        amp: "Clean '65 combo",
        drive: 1,
        bass: 6,
        mid: 5,
        treble: 4,
        fx: "Plate reverb, 25%",
        pickup: "Neck",
        notes: "Roll the tone knob back a touch. Thumb carries the bass.",
      },
      {
        id: "tp2",
        name: "Campfire strum",
        amp: "Acoustic sim",
        drive: 0,
        bass: 4,
        mid: 6,
        treble: 6,
        fx: "Room, short",
        pickup: "Piezo blend",
        notes: "Light pick, strum from the wrist.",
      },
      {
        id: "tp3",
        name: "Soft crunch",
        amp: "British plexi-style",
        drive: 4,
        bass: 5,
        mid: 7,
        treble: 5,
        fx: "Slapback delay, 120 ms",
        pickup: "Bridge",
      },
    ],
    books: [
      { id: "b1", title: "Piranesi", author: "Susanna Clarke", totalPages: 272, currentPage: 128, status: "reading", hue: 278 },
      { id: "b2", title: "The Pragmatic Programmer", author: "Hunt & Thomas", totalPages: 352, currentPage: 64, status: "reading", hue: 140 },
      { id: "b3", title: "A Psalm for the Wild-Built", author: "Becky Chambers", totalPages: 160, currentPage: 160, status: "finished", finishedOn: daysAgo(9, now), hue: 20 },
      { id: "b4", title: "Klara and the Sun", author: "Kazuo Ishiguro", currentPage: 0, status: "want", hue: 340 },
      { id: "b5", title: "Range", author: "David Epstein", currentPage: 0, status: "want", hue: 200 },
    ],
    bookNotes: [
      { id: "n1", bookId: "b1", kind: "highlight", text: "The house as something kind, not a maze to escape.", page: 5, date: daysAgo(6, now) },
      { id: "n2", bookId: "b1", kind: "note", text: "The statues feel like a memory palace. Try one for chord shapes?", page: 88, date: daysAgo(2, now) },
      { id: "n3", bookId: "b2", kind: "note", text: "Tracer bullets: build a thin slice end to end before polishing any layer.", page: 51, date: daysAgo(3, now) },
    ],
    projects: [
      { id: "p1", name: "Roomtone", nextAction: "Refactor sidebar icons", status: "active" },
      { id: "p2", name: "Dotfiles cleanup", nextAction: "Move shell aliases into one file", status: "paused" },
      { id: "p3", name: "Tiny weather CLI", nextAction: "", status: "shipped" },
    ],
    shipped: [
      { id: "sh1", projectId: "p3", title: "Tiny weather CLI v1.0", date: daysAgo(11, now) },
      { id: "sh2", projectId: "p1", title: "Roomtone hero scene, first pass", date: daysAgo(4, now) },
      { id: "sh3", projectId: "p1", title: "Category cards with progress rings", date: daysAgo(1, now) },
    ],
    learning: [
      { id: "l1", title: "CSS anchor positioning", done: false },
      { id: "l2", title: "Postgres row level security", done: false },
      { id: "l3", title: "Rust ownership, chapter 4", done: false },
      { id: "l4", title: "View transitions API", done: true },
    ],
    checkIns: [
      { date: daysAgo(1, now), mood: 4, energy: 3, reflection: "Long practice felt easy today. Code review went fine.", gratitude: ["Warm tea", "A quiet morning", "Finally nailed the G to C change"] },
      { date: daysAgo(2, now), mood: 3, energy: 2, reflection: "Tired, but read before bed instead of scrolling.", gratitude: ["Rain on the window", "A good chapter"] },
      { date: daysAgo(4, now), mood: 5, energy: 4, reflection: "Shipped the hero scene. Walked by the lake.", gratitude: ["Shipping", "Sunset walk", "Friends who listen"] },
      { date: daysAgo(6, now), mood: 3, energy: 3, gratitude: ["New strings"] },
    ],
    journal: [
      { id: "j1", date: daysAgo(1, now), text: "Played Blackbird slowly for twenty minutes and it finally started to feel like music instead of homework.", createdAt: now.getTime() - 86_400_000 },
      { id: "j2", date: daysAgo(4, now), text: "Shipped the first pass of the meadow. Want the string lights to feel warmer when I practice.", createdAt: now.getTime() - 4 * 86_400_000 },
    ],
    reminders: [
      { id: "r1", text: "Stretch your hands before practice", when: "Before guitar", enabled: true },
      { id: "r2", text: "A glass of water with your first commit", when: "Morning", enabled: true },
      { id: "r3", text: "Screens dim, book open", when: "22:30", enabled: true },
      { id: "r4", text: "Step outside while the light is good", when: "Golden hour", enabled: false },
    ],
    intentions: {},
    singingDone: {},
    shutdownDone: {},
    trackers,
    trackerEntries,
    timer: null,
  };
}

/** A blank slate: default goals and settings, no history. */
export function emptyData(now: Date = new Date()): PersistedState {
  const s = buildSeed(now);
  return {
    ...s,
    logs: [],
    tasks: [],
    songs: [],
    tones: [],
    books: [],
    bookNotes: [],
    projects: [],
    shipped: [],
    learning: [],
    checkIns: [],
    journal: [],
    reminders: [],
    intentions: {},
    singingDone: {},
    shutdownDone: {},
    trackers: [],
    trackerEntries: [],
    timer: null,
    settings: { ...s.settings, name: "friend" },
  };
}

/** Maya's trackers: the original three, plus a walk, meditation, writing and a weekly call home. */
const DEMO_TRACKERS = ["guitar", "deep-work", "books", "walk", "meditation", "writing", "call-family"];

function demoTrackers(logs: ActivityLog[], now: Date): { trackers: Tracker[]; trackerEntries: TrackerEntry[] } {
  const rand = mulberry32(20261222);
  const since = now.getTime() - 14 * 86_400_000;
  const trackers = DEMO_TRACKERS.map((id, i) => trackerFromTemplate(templateById(id)!, i, since));
  const byTemplate = (id: string) => trackers.find((t) => t.templateId === id)!;
  const entries: TrackerEntry[] = [];
  const add = (t: Tracker, date: string, value?: number) => {
    const xp = entryXp(t, { logs, entries, goals: DEFAULT_GOALS }, { date, value });
    entries.push({ id: `seed_e${entries.length}`, trackerId: t.id, date, value, xp, createdAt: since + entries.length * 60_000 });
  };
  for (let i = 13; i >= 1; i--) {
    const d = daysAgo(i, now);
    if (rand() > 0.35) add(byTemplate("meditation"), d, 10);
    if (rand() > 0.55) add(byTemplate("writing"), d, 10 + Math.round(rand() * 25));
    if (weekdayOf(d) === 0 || rand() > 0.85) add(byTemplate("call-family"), d, 1);
  }
  add(byTemplate("meditation"), dayKey(now), 10);
  return { trackers, trackerEntries: entries };
}
