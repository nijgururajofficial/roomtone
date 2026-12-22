import type { ActivityType, Area, Frequency, Goals, PracticeKind, SceneEffect, Tint, Tracker, TrackerType } from "../types";

/**
 * Trackers someone can add. A few are linked to what Roomtone already tracks
 * (guitar sessions, deep work, pages read, walks): their numbers come from the
 * existing activity logs and pages, so nothing has to move.
 */
export type TrackerTemplate = {
  id: string;
  name: string;
  /** One line under the name in the library. */
  blurb: string;
  icon: string;
  tint: Tint;
  area: Area;
  type: TrackerType;
  target?: number;
  unit?: string;
  step?: number;
  combine?: "sum" | "last";
  under?: boolean;
  frequency: Frequency;
  days?: number[];
  effect: SceneEffect;
  xp: number;
  link?: {
    /** Activity logs that count toward it. */
    types: ActivityType[];
    /** The daily goal in Settings that serves as its target. */
    goal?: keyof Goals;
    /** Where its full page lives. */
    href: string;
    /** The practice timer it starts. */
    timer?: PracticeKind;
  };
};

export const LIBRARY: TrackerTemplate[] = [
  {
    id: "guitar",
    name: "Guitar practice",
    blurb: "Minutes with the guitar, songs and tone presets",
    icon: "guitar",
    tint: "peach",
    area: "music",
    type: "timer",
    unit: "min",
    frequency: "daily",
    effect: "notes",
    xp: 0,
    link: { types: ["guitar"], goal: "guitarMin", href: "/music", timer: "guitar" },
  },
  {
    id: "singing",
    name: "Singing practice",
    blurb: "Warm-ups and a verse or two",
    icon: "mic",
    tint: "rose",
    area: "music",
    type: "timer",
    target: 15,
    unit: "min",
    frequency: "daily",
    effect: "notes",
    xp: 0,
    link: { types: ["singing"], href: "/music", timer: "singing" },
  },
  {
    id: "deep-work",
    name: "Deep work",
    blurb: "Focused time on what matters",
    icon: "code",
    tint: "lavender",
    area: "code",
    type: "timer",
    unit: "min",
    frequency: "daily",
    effect: "fireflies",
    xp: 0,
    link: { types: ["coding"], goal: "codeMin", href: "/code", timer: "coding" },
  },
  {
    id: "shipping",
    name: "Project shipping",
    blurb: "Something small out the door each week",
    icon: "rocket",
    tint: "butter",
    area: "code",
    type: "counter",
    target: 1,
    unit: "shipped",
    frequency: "weekly",
    effect: "stars",
    xp: 0,
    link: { types: ["ship"], href: "/code" },
  },
  {
    id: "books",
    name: "Books",
    blurb: "Pages read, the book you're in, notes",
    icon: "book",
    tint: "sage",
    area: "reading",
    type: "counter",
    unit: "pages",
    step: 5,
    frequency: "daily",
    effect: "sparkles",
    xp: 0,
    link: { types: ["reading"], goal: "pages", href: "/reading" },
  },
  {
    id: "articles",
    name: "Articles",
    blurb: "One good long read",
    icon: "newspaper",
    tint: "sage",
    area: "reading",
    type: "counter",
    target: 1,
    unit: "articles",
    step: 1,
    frequency: "daily",
    effect: "sparkles",
    xp: 15,
  },
  {
    id: "language",
    name: "Language",
    blurb: "A little practice, every day",
    icon: "languages",
    tint: "sky",
    area: "reading",
    type: "timer",
    target: 15,
    unit: "min",
    frequency: "daily",
    effect: "sparkles",
    xp: 20,
  },
  {
    id: "workout",
    name: "Workout",
    blurb: "Three times a week, at your pace",
    icon: "dumbbell",
    tint: "sky",
    area: "health",
    type: "timer",
    target: 30,
    unit: "min",
    frequency: "days",
    days: [1, 3, 5],
    effect: "sunlight",
    xp: 30,
  },
  {
    id: "walk",
    name: "Walk",
    blurb: "Minutes outside on foot",
    icon: "footprints",
    tint: "sage",
    area: "health",
    type: "counter",
    unit: "min",
    step: 10,
    frequency: "daily",
    effect: "sunlight",
    xp: 0,
    link: { types: ["walk"], goal: "walkMin", href: "/life" },
  },
  {
    id: "meditation",
    name: "Meditation",
    blurb: "A few quiet minutes",
    icon: "flower",
    tint: "lavender",
    area: "health",
    type: "timer",
    target: 10,
    unit: "min",
    frequency: "daily",
    effect: "flowers",
    xp: 20,
  },
  {
    id: "money",
    name: "Money",
    blurb: "Jot down what you spend, so nothing surprises you",
    icon: "wallet",
    tint: "butter",
    area: "life",
    type: "number",
    unit: "spent",
    combine: "sum",
    frequency: "daily",
    effect: "sparkles",
    xp: 10,
  },
  {
    id: "call-family",
    name: "Call family",
    blurb: "Hear a voice you love",
    icon: "phone",
    tint: "rose",
    area: "life",
    type: "check",
    target: 2,
    frequency: "weekly",
    effect: "flowers",
    xp: 20,
  },
  {
    id: "writing",
    name: "Writing",
    blurb: "Pages, posts or lyrics",
    icon: "pen",
    tint: "butter",
    area: "creative",
    type: "timer",
    target: 20,
    unit: "min",
    frequency: "daily",
    effect: "stars",
    xp: 25,
  },
  {
    id: "screen-time",
    name: "Screen time",
    blurb: "Hours on your phone, kept gentle",
    icon: "smartphone",
    tint: "sky",
    area: "life",
    type: "number",
    target: 3,
    unit: "hours",
    combine: "last",
    under: true,
    frequency: "daily",
    effect: "stars",
    xp: 15,
  },
  {
    id: "plants",
    name: "Plants",
    blurb: "Water them on their days",
    icon: "sprout",
    tint: "sage",
    area: "life",
    type: "check",
    frequency: "days",
    days: [0, 3],
    effect: "flowers",
    xp: 10,
  },
];

/**
 * The calm base: always there, never removed. Each can be hidden from Today.
 * They're stored as tracker rows only once someone hides or moves one.
 */
export const CORE = [
  { id: "core-life", name: "Life", blurb: "Sleep, water, mood and energy" },
  { id: "core-planning", name: "Today list", blurb: "Today and tonight's list" },
  { id: "core-harmony", name: "Harmony", blurb: "How evenly your day is spread" },
  { id: "core-journal", name: "Reflection", blurb: "A line about today, and gratitude" },
] as const;
export type CoreId = (typeof CORE)[number]["id"];

export const isCore = (t: Pick<Tracker, "id">) => t.id.startsWith("core-");

const byId = new Map(LIBRARY.map((t) => [t.id, t]));
export const templateById = (id: string | undefined) => (id ? byId.get(id) : undefined);
export const templateFor = (t: Pick<Tracker, "templateId">) => templateById(t.templateId);

/** Trackers made from the library get a fixed id, so every device agrees on it. */
export const libraryTrackerId = (templateId: string) => `t-${templateId}`;

export function trackerFromTemplate(tpl: TrackerTemplate, position: number, now = Date.now()): Tracker {
  return {
    id: libraryTrackerId(tpl.id),
    templateId: tpl.id,
    name: tpl.name,
    icon: tpl.icon,
    tint: tpl.tint,
    area: tpl.area,
    type: tpl.type,
    target: tpl.target,
    unit: tpl.unit,
    step: tpl.step,
    combine: tpl.combine,
    under: tpl.under,
    frequency: tpl.frequency,
    days: tpl.days ?? [],
    onDashboard: true,
    xp: tpl.xp,
    effect: tpl.effect,
    position,
    paused: false,
    archived: false,
    createdAt: now,
  };
}

/** A hidden core card, as a row. Most fields are placeholders the row needs. */
export function coreRow(id: CoreId, onDashboard: boolean, position: number): Tracker {
  const core = CORE.find((c) => c.id === id)!;
  return {
    id,
    templateId: id,
    name: core.name,
    icon: "heart",
    tint: "rose",
    area: "life",
    type: "check",
    frequency: "daily",
    days: [],
    onDashboard,
    xp: 0,
    effect: "flowers",
    position,
    paused: false,
    archived: false,
    createdAt: 0,
  };
}

/** What someone who has never chosen trackers sees: the dashboard as it was before trackers existed. */
export const DEFAULT_TEMPLATE_IDS = ["guitar", "deep-work", "books"];

export function defaultTrackers(now = 0): Tracker[] {
  return DEFAULT_TEMPLATE_IDS.map((id, i) => trackerFromTemplate(byId.get(id)!, i, now));
}

export const ONBOARDING_MIN = 3;
export const ONBOARDING_MAX = 6;

/**
 * Keep exactly these library trackers, in this order. Others from the library
 * are removed (their history stays); custom trackers and core cards are untouched.
 */
export function chooseFromLibrary(existing: Tracker[], templateIds: string[], now = Date.now()): Tracker[] {
  const chosen = templateIds.filter((id) => byId.has(id));
  const order = new Map(chosen.map((id, i) => [id, i]));
  const next = existing.map((t) => {
    if (isCore(t) || !t.templateId) return t;
    const i = order.get(t.templateId);
    return i === undefined ? { ...t, archived: true } : { ...t, archived: false, paused: false, onDashboard: true, position: i };
  });
  for (const id of chosen) {
    if (!next.some((t) => t.templateId === id && !isCore(t))) next.push(trackerFromTemplate(byId.get(id)!, order.get(id)!, now));
  }
  // Custom trackers follow the chosen ones, in their old order.
  let pos = chosen.length;
  return next.map((t) => (!isCore(t) && !t.templateId && !t.archived ? { ...t, position: pos++ } : t));
}
