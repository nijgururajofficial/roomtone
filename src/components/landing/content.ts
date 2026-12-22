/** Everything the landing page says and counts, kept apart from how it looks. */

export const ICON = {
  guitar: "♪",
  singing: "♫",
  code: "</>",
  books: "❧",
  language: "Å",
  // The trailing marker asks for the plain symbol, so phones don't draw a red emoji.
  workout: "❤\uFE0E",
  money: "●",
  writing: "✎",
  plants: "❀",
  plan: "≡",
  spark: "✦",
  moon: "☽",
  check: "✓",
} as const;

export const NAV = [
  { href: "#day", label: "Your day" },
  { href: "#trackers", label: "Trackers" },
  { href: "#harmony", label: "Harmony" },
  { href: "#themes", label: "Themes" },
  { href: "#faq", label: "FAQ" },
] as const;

/* ------------------------------------------------------------------ */
/* Hero card                                                            */
/* ------------------------------------------------------------------ */

export type LogId = "guitar" | "code" | "books";

export const HERO_ROWS: {
  id: LogId;
  name: string;
  icon: string;
  unit: string;
  start: number;
  goal: number;
  step: number;
  xp: number;
  done: string;
  note: string;
  action: string;
}[] = [
  { id: "guitar", name: "Guitar practice", icon: ICON.guitar, unit: "min", start: 20, goal: 30, step: 10, xp: 15, done: "done, notes everywhere", note: ICON.guitar, action: "Log 10 min" },
  { id: "code", name: "Deep work", icon: ICON.code, unit: "min", start: 90, goal: 120, step: 25, xp: 20, done: "done, fireflies out", note: ICON.spark, action: "Log 25 min" },
  { id: "books", name: "Books", icon: ICON.books, unit: "pages", start: 12, goal: 20, step: 8, xp: 10, done: "done, lamp warm", note: ICON.books, action: "Log 8 pages" },
];

export const HERO_XP = 120;
/** Life always has a little weight of its own: the day itself. */
const LIFE_WEIGHT = 36;

export type Share = { id: "music" | "code" | "reading" | "life"; label: string; value: number; percent: number };

/** How today spreads across the four areas, and what to say about it. */
export function readHarmony(amounts: Record<LogId, number>): { shares: Share[]; status: string; note: string } {
  const parts = [
    { id: "music" as const, label: "Music", value: amounts.guitar },
    { id: "code" as const, label: "Code", value: amounts.code },
    { id: "reading" as const, label: "Reading", value: amounts.books },
    { id: "life" as const, label: "Life", value: LIFE_WEIGHT },
  ];
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const shares = parts.map((p) => ({ ...p, percent: Math.round((p.value / total) * 100) }));
  const sorted = [...parts].sort((a, b) => b.value - a.value);
  const top = sorted[0];
  const low = sorted[sorted.length - 1].label.toLowerCase();
  const lead = top.value / total;

  if (lead > 0.52) return { shares, status: "One note is loud", note: `${top.label} is carrying today. A little ${low} would soften it.` };
  if (lead >= 0.42) return { shares, status: "Balanced-ish", note: `${top.label} leads, gently. A touch more ${low} would round it out.` };
  return { shares, status: "In harmony", note: "Music, code, reading, and life are sharing the day. The whole room glows." };
}

export const TOUR = [
  { label: "Log in one tap", note: "One tap logs ten minutes of practice. No form, ever." },
  { label: "Harmony rebalances", note: "Harmony shifts the moment you log, and names what is missing." },
  { label: "The room reacts", note: "XP lands, notes float, and the scene changes with you." },
] as const;

/* ------------------------------------------------------------------ */
/* Marquees                                                             */
/* ------------------------------------------------------------------ */

export const MARQUEE_TRACKERS: [icon: string, label: string][] = [
  [ICON.guitar, "Guitar practice"],
  [ICON.singing, "Singing"],
  [ICON.code, "Deep work"],
  [ICON.books, "Books"],
  [ICON.language, "Language"],
  [ICON.workout, "Workout"],
  [ICON.money, "Money"],
  [ICON.writing, "Writing"],
  [ICON.plants, "Plants"],
  [ICON.plan, "Plan"],
  [ICON.writing, "Journal"],
  [ICON.plants, "Life"],
];

export const MARQUEE_LINES = [
  "Harmony, not hustle",
  "Nine themes",
  "A private journal",
  "XP the scene can feel",
  "Missed yesterday, still counts today",
  "Balance, not burnout",
  "No streak shame",
  "One tap to log",
  "Archive, never delete",
];

/* ------------------------------------------------------------------ */
/* The living day                                                       */
/* ------------------------------------------------------------------ */

export const DAY_STEPS = [
  {
    id: "morning",
    name: "Morning",
    title: "Plan gently, before the day gets loud.",
    body: "Life, Journal, and Plan are already waiting when you arrive. Choose the three things that would make today feel like yours, then let the sky do the rest.",
    time: "7:30 AM · dew on the hills",
  },
  {
    id: "focus",
    name: "Focus",
    title: "Deep work, one honest block at a time.",
    body: "A timer, a target, and fireflies gathering around the laptop as the minutes land. Logging takes one tap, so focus never breaks for bookkeeping.",
    time: "10:15 AM · clear sky, deep work weather",
  },
  {
    id: "practice",
    name: "Practice",
    title: "Guitar out, string lights on.",
    body: "Ten gentle minutes still counts. Notes float up from the card, XP lands, and Harmony notices that music has rejoined the day.",
    time: "5:40 PM · golden hour practice",
  },
  {
    id: "reading",
    name: "Reading",
    title: "Fifteen pages before the light goes.",
    body: "Books, language, writing, plants. The quiet trackers are often the ones that round a day out, and Roomtone keeps a lamp warm for them.",
    time: "8:20 PM · lamp warming",
  },
  {
    id: "wind",
    name: "Wind-down",
    title: "Reflect, do not judge.",
    body: "As the sky goes plum, your journal rises to the top and the dashboard dims around it. Missed yesterday, still counts today.",
    time: "10:05 PM · moon up, journal open",
  },
] as const;

/** Plan's symbol is drawn in CSS (lp-tile-day-plan). */
export const DAY_ROWS = [
  { id: "plan", name: "Plan", icon: "", detail: "Tonight, gently · 3 things", xp: 10, fill: 66 },
  { id: "code", name: "Deep work", icon: ICON.code, detail: "90 of 120 min · fireflies gathering", xp: 20, fill: 75 },
  { id: "guitar", name: "Guitar practice", icon: ICON.guitar, detail: "20 of 30 min · notes floating", xp: 15, fill: 66 },
  { id: "books", name: "Books", icon: ICON.books, detail: "12 of 20 pages · lamp warming", xp: 10, fill: 60 },
  { id: "journal", name: "Journal", icon: ICON.moon, detail: "Missed the morning practice. The evening one still counted.", xp: 10, fill: 84 },
] as const;

/* ------------------------------------------------------------------ */
/* Tracker picker and builder                                           */
/* ------------------------------------------------------------------ */

export type Tint = "peach" | "lavender" | "sage" | "sand" | "blue" | "pink";

export type RoomTracker = { id: string; name: string; icon: string; detail: string; kind: string; tint: Tint; fill: number };

export const BUILT_IN: RoomTracker[] = [
  { id: "life", name: "Life", icon: ICON.plants, detail: "The day itself", kind: "Built in", tint: "sand", fill: 55 },
  { id: "journal", name: "Journal", icon: ICON.writing, detail: "One honest paragraph", kind: "Built in", tint: "lavender", fill: 40 },
  { id: "plan", name: "Plan", icon: ICON.plan, detail: "Tonight, gently", kind: "Built in", tint: "sage", fill: 65 },
];

export const LIBRARY: RoomTracker[] = [
  { id: "guitar", name: "Guitar practice", icon: ICON.guitar, detail: "Timer · 30 min", kind: "Creative", tint: "peach", fill: 66 },
  { id: "singing", name: "Singing", icon: ICON.singing, detail: "Timer · 15 min", kind: "Creative", tint: "pink", fill: 40 },
  { id: "deep-work", name: "Deep work", icon: ICON.code, detail: "Timer · focused blocks", kind: "Work", tint: "lavender", fill: 75 },
  { id: "books", name: "Books", icon: ICON.books, detail: "Pages · before bed", kind: "Learning", tint: "sage", fill: 60 },
  { id: "language", name: "Language", icon: ICON.language, detail: "A little, daily", kind: "Learning", tint: "blue", fill: 50 },
  { id: "workout", name: "Workout", icon: ICON.workout, detail: "Yes or no", kind: "Body and mind", tint: "peach", fill: 45 },
  { id: "money", name: "Money", icon: ICON.money, detail: "One honest number", kind: "Money", tint: "sand", fill: 35 },
  { id: "writing", name: "Writing", icon: ICON.writing, detail: "Words · 300 a day", kind: "Creative", tint: "lavender", fill: 55 },
  { id: "plants", name: "Plants", icon: ICON.plants, detail: "Water and light", kind: "Home and life", tint: "sage", fill: 80 },
];

export const DEFAULT_PICKS = ["guitar", "deep-work", "books"];

export function roomAdvice(total: number) {
  if (total <= 3) return "Just the defaults. A quiet room, ready when you are.";
  if (total <= 6) return "That is a sweet spot. Enough to feel held, not homework.";
  if (total <= 9) return "A full room. Pin your top four and let the rest wait below.";
  return "That is a lot of furniture. You can pause any of it later, history intact.";
}

export const BUILDER_TYPES = [
  { id: "timer", label: "Timer", line: "Timer · start and pause on Today" },
  { id: "counter", label: "Counter", line: "Counter · tap to add one" },
  { id: "yesno", label: "Yes or no", line: "Yes or no · a soft done toggle" },
  { id: "number", label: "Number", line: "Number · log any amount" },
] as const;

export const BUILDER_ICONS = [
  { glyph: ICON.guitar, label: "Note" },
  { glyph: ICON.spark, label: "Spark" },
  { glyph: ICON.plants, label: "Flower" },
  { glyph: ICON.moon, label: "Moon" },
  { glyph: ICON.writing, label: "Pencil" },
  { glyph: ICON.workout, label: "Heart" },
];

export const TINTS: { id: Tint; label: string }[] = [
  { id: "peach", label: "Peach" },
  { id: "lavender", label: "Lavender" },
  { id: "sage", label: "Sage" },
  { id: "sand", label: "Sand" },
  { id: "blue", label: "Blue" },
  { id: "pink", label: "Pink" },
];

export type CustomTracker = { name: string; type: (typeof BUILDER_TYPES)[number]["id"]; icon: string; tint: Tint };
export const FIRST_CUSTOM: CustomTracker = { name: "Evening riyaz", type: "timer", icon: ICON.guitar, tint: "peach" };

export function customAsTracker(custom: CustomTracker): RoomTracker {
  return {
    id: "custom",
    name: custom.name.trim() || "Your tracker",
    icon: custom.icon,
    detail: BUILDER_TYPES.find((t) => t.id === custom.type)!.line,
    kind: "Creative · custom",
    tint: custom.tint,
    fill: 42,
  };
}

/* ------------------------------------------------------------------ */
/* Harmony                                                              */
/* ------------------------------------------------------------------ */

export const HARMONY_DAYS = [
  {
    label: "A code-heavy day",
    bars: { code: 45, life: 25, music: 20, reading: 10 },
    note: "Code is carrying today. Ten gentle minutes of guitar and fifteen pages before bed would soften it.",
  },
  {
    label: "After one gentle nudge",
    bars: { code: 32, life: 24, music: 26, reading: 18 },
    note: "After one gentle nudge, the day is shared. Nothing got louder, the quiet parts just got heard.",
  },
] as const;

export const HARMONY_ROWS = [
  { id: "code", label: "Code" },
  { id: "life", label: "Life" },
  { id: "music", label: "Music" },
  { id: "reading", label: "Reading" },
] as const;

/* ------------------------------------------------------------------ */
/* Themes                                                               */
/* ------------------------------------------------------------------ */

export const ROOMS = [
  { id: "cream", name: "Cream", chip: `${ICON.guitar} Guitar · 20 min`, line: "The signature. Peach sunset, lavender sky, sage hills, plum ink." },
  { id: "plum", name: "Plum night", chip: `${ICON.moon} Journal · tonight`, line: "Deep plum after dark, lantern light on every card, stars out." },
  { id: "greenhouse", name: "Night Greenhouse", chip: `${ICON.plants} Plants · watered`, line: "Glass, leaves, and warm bulbs. Made for slow evenings." },
  { id: "felt", name: "Felt & Stitch", chip: `${ICON.writing} Writing · 300 words`, line: "Handmade and soft, like a planner a friend sewed for you." },
  { id: "tidepool", name: "Tidepool", chip: `${ICON.workout} Workout · done`, line: "Cool water and sea glass. Calm, with a breeze through it." },
  { id: "tape", name: "Tape Deck", chip: `${ICON.singing} Singing · 15 min`, line: "Warm beige and retro reels, for days that sound like a favorite recording." },
] as const;

export type Room = (typeof ROOMS)[number]["id"];

/* ------------------------------------------------------------------ */
/* Principles, questions                                                */
/* ------------------------------------------------------------------ */

export const STATS = [
  { value: 9, label: "themes to live in" },
  { value: 3, label: "trackers built in" },
  { value: 6, label: "tracker categories" },
  { value: 1, label: "tap to log anything" },
];

export const QUESTIONS = [
  {
    q: "Can I create my own trackers?",
    a: "Yes. Name it, pick a type, category, icon, and tint, add a target if you want one, and watch the exact card preview as you build. If it exists in your life, it can live in your room.",
  },
  {
    q: "How many trackers should I start with?",
    a: "Three to six, on top of Life, Journal, and Plan. Guitar practice, Deep work, and Books is a lovely first room. You can add Language, Workout, Money, or anything custom whenever it starts to matter.",
  },
  {
    q: "What happens when I miss a day?",
    a: "Nothing breaks. Roomtone counts showing up, not perfection, and Harmony simply suggests a gentle way back in. Missed yesterday, still counts today.",
  },
  {
    q: "Can the theme follow the time of day?",
    a: "Yes. Follow the sky moves from a Cream morning through golden hour to a plum night on its own. The other eight themes, from Night Greenhouse to Tidepool, are one tap away whenever you want a different light.",
  },
  {
    q: "Can I hide a tracker without losing it?",
    a: "Pause or archive anything, any time. Your logged history, XP, and Harmony records are never deleted, and restoring a tracker brings it back exactly as it was.",
  },
  {
    q: "Does it work on my phone?",
    a: "Daily logging is designed for the phone first: thumb-friendly cards, one-tap actions, and an Undo for every mis-tap. The room feels the same on a bigger screen, just with more sky.",
  },
];
