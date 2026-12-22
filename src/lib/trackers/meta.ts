import {
  Apple,
  Bike,
  BookOpen,
  Brain,
  Briefcase,
  Bug,
  Camera,
  CircleCheck,
  CloudRain,
  CodeXml,
  Coffee,
  Droplet,
  Dumbbell,
  Flower2,
  Footprints,
  Gauge,
  Gift,
  GraduationCap,
  Guitar,
  Hash,
  Headphones,
  Heart,
  HeartPulse,
  House,
  Languages,
  Leaf,
  Lightbulb,
  ListTodo,
  MicVocal,
  Moon,
  Music,
  Newspaper,
  Palette,
  PenLine,
  Phone,
  Piano,
  PiggyBank,
  Pill,
  Plane,
  Plus,
  Rocket,
  Shapes,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  StickyNote,
  Sun,
  Target,
  Timer,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Area, Frequency, SceneEffect, Tint, TrackerType } from "../types";

type Colors = { color: string; tint: string; ink: string };

/** The six pastel tints a tracker can wear. Four reuse the original category colours. */
export const TINTS: Record<Tint, Colors & { label: string }> = {
  peach: { label: "Peach", color: "var(--peach)", tint: "var(--guitar-tint)", ink: "var(--guitar-ink)" },
  lavender: { label: "Lavender", color: "var(--lavender)", tint: "var(--code-tint)", ink: "var(--code-ink)" },
  sage: { label: "Sage", color: "var(--sage)", tint: "var(--reading-tint)", ink: "var(--reading-ink)" },
  rose: { label: "Rose", color: "var(--rose)", tint: "var(--life-tint)", ink: "var(--life-ink)" },
  sky: { label: "Sky", color: "var(--sky)", tint: "var(--sky-tint)", ink: "var(--sky-ink)" },
  butter: { label: "Butter", color: "var(--butter)", tint: "var(--butter-tint)", ink: "var(--butter-ink)" },
};
export const TINT_ORDER: Tint[] = ["peach", "lavender", "sage", "rose", "sky", "butter"];

export const AREA_ORDER: Area[] = ["music", "code", "reading", "life", "health", "creative", "custom"];

export const AREAS: Record<Area, Colors & { label: string; icon: LucideIcon; effect: SceneEffect }> = {
  music: { ...TINTS.peach, label: "Music", icon: Guitar, effect: "notes" },
  code: { ...TINTS.lavender, label: "Code", icon: CodeXml, effect: "fireflies" },
  reading: { ...TINTS.sage, label: "Reading", icon: BookOpen, effect: "sparkles" },
  life: { ...TINTS.rose, label: "Life", icon: Leaf, effect: "flowers" },
  health: { ...TINTS.sky, label: "Health", icon: HeartPulse, effect: "sunlight" },
  creative: { ...TINTS.butter, label: "Creative", icon: Palette, effect: "stars" },
  custom: { label: "Custom", color: "var(--mist)", tint: "var(--mist-tint)", ink: "var(--mist-ink)", icon: Shapes, effect: "sparkles" },
};

export const EFFECT_ORDER: SceneEffect[] = ["notes", "fireflies", "sparkles", "flowers", "stars", "rain", "sunlight"];

export const EFFECTS: Record<SceneEffect, { label: string; icon: LucideIcon }> = {
  notes: { label: "Notes", icon: Music },
  fireflies: { label: "Fireflies", icon: Lightbulb },
  sparkles: { label: "Sparkles", icon: Sparkles },
  flowers: { label: "Flowers", icon: Flower2 },
  stars: { label: "Stars", icon: Star },
  rain: { label: "Rain", icon: CloudRain },
  sunlight: { label: "Sunlight", icon: Sun },
};

export const TYPE_ORDER: TrackerType[] = ["check", "counter", "timer", "number", "scale", "progress", "list", "note"];

export const TYPES: Record<TrackerType, { label: string; how: string; example: string; icon: LucideIcon }> = {
  check: { label: "Check", how: "Done or not done", example: "Meditate, call mom, no sugar", icon: CircleCheck },
  counter: { label: "Counter", how: "Tap to add", example: "Water glasses, pages, push-ups", icon: Plus },
  timer: { label: "Timer", how: "Start and stop", example: "Guitar, coding, workout", icon: Timer },
  number: { label: "Number", how: "Enter a value", example: "Weight, money saved, steps", icon: Hash },
  scale: { label: "Scale", how: "1 to 5", example: "Mood, energy, focus, stress", icon: Gauge },
  progress: { label: "Progress", how: "Current toward a total", example: "Book pages, course lessons, savings", icon: TrendingUp },
  list: { label: "List", how: "Collect items", example: "Songs, ideas, places to visit", icon: ListTodo },
  note: { label: "Note", how: "A short line of text", example: "Gratitude, lesson learned, lyric idea", icon: StickyNote },
};

export const FREQUENCIES: Record<Frequency, string> = {
  daily: "Every day",
  weekly: "Each week",
  days: "On chosen days",
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
/** Monday first, the way most people plan a week. */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** Icons a tracker can use. Stored by key, so renaming a component never breaks saved trackers. */
export const TRACKER_ICONS: Record<string, LucideIcon> = {
  guitar: Guitar,
  mic: MicVocal,
  piano: Piano,
  music: Music,
  headphones: Headphones,
  code: CodeXml,
  rocket: Rocket,
  bug: Bug,
  briefcase: Briefcase,
  book: BookOpen,
  newspaper: Newspaper,
  languages: Languages,
  graduation: GraduationCap,
  lightbulb: Lightbulb,
  dumbbell: Dumbbell,
  footprints: Footprints,
  bike: Bike,
  flower: Flower2,
  heart: Heart,
  brain: Brain,
  droplet: Droplet,
  apple: Apple,
  pill: Pill,
  moon: Moon,
  sun: Sun,
  coffee: Coffee,
  wallet: Wallet,
  piggy: PiggyBank,
  phone: Phone,
  home: House,
  sprout: Sprout,
  smartphone: Smartphone,
  plane: Plane,
  gift: Gift,
  pen: PenLine,
  palette: Palette,
  camera: Camera,
  star: Star,
  target: Target,
  note: StickyNote,
};
export const ICON_KEYS = Object.keys(TRACKER_ICONS);

export const trackerIcon = (key: string): LucideIcon => TRACKER_ICONS[key] ?? Shapes;

/** Icons that fit each category, offered first in the builder. */
const AREA_ICONS: Record<Area, string[]> = {
  music: ["guitar", "mic", "piano", "music", "headphones"],
  code: ["code", "rocket", "bug", "briefcase", "lightbulb"],
  reading: ["book", "newspaper", "languages", "graduation", "pen"],
  life: ["home", "phone", "heart", "coffee", "sprout", "sun"],
  health: ["dumbbell", "footprints", "droplet", "apple", "moon", "brain"],
  creative: ["palette", "camera", "pen", "music", "lightbulb"],
  custom: ["star", "target", "note", "sprout", "gift"],
};

/** Words in a tracker's name that point at an icon. Checked in order, so "screen time" wins over "phone". */
const NAME_ICONS: [RegExp, string][] = [
  [/screen|scroll|social|instagram|tiktok/i, "smartphone"],
  [/water|drink|hydrat|glass/i, "droplet"],
  [/walk|step|run|jog|hike/i, "footprints"],
  [/bike|cycl/i, "bike"],
  [/gym|workout|lift|push|stretch|yoga|exercise/i, "dumbbell"],
  [/sleep|bed|nap/i, "moon"],
  [/meditat|mind|breath|calm/i, "brain"],
  [/vitamin|pill|med/i, "pill"],
  [/fruit|veg|eat|food|meal|sugar/i, "apple"],
  [/coffee|caffeine|tea/i, "coffee"],
  [/call|mom|dad|family|friend/i, "phone"],
  [/money|spend|sav|budget|invest/i, "piggy"],
  [/journal|writ|gratitude|diary/i, "pen"],
  [/read|book|page/i, "book"],
  [/news|article/i, "newspaper"],
  [/language|spanish|french|german|japanese|duolingo/i, "languages"],
  [/learn|study|course|lesson|class/i, "graduation"],
  [/guitar/i, "guitar"],
  [/sing|voice|vocal/i, "mic"],
  [/piano|keys/i, "piano"],
  [/music|song|practice/i, "music"],
  [/code|coding|program|ship|deploy/i, "code"],
  [/draw|paint|art|sketch|design/i, "palette"],
  [/photo|camera/i, "camera"],
  [/plant|garden|water the/i, "sprout"],
  [/clean|tidy|chore|laundry|dish/i, "home"],
  [/travel|trip|flight/i, "plane"],
  [/idea/i, "lightbulb"],
];

/** About ten icons to offer first: hints from the name, then the category's own, then the one chosen. */
export function suggestedIcons(name: string, area: Area, current: string): string[] {
  const fromName = NAME_ICONS.filter(([re]) => re.test(name)).map(([, key]) => key);
  const list = [...new Set([...fromName, ...AREA_ICONS[area], ...AREA_ICONS.custom])].filter((k) => k in TRACKER_ICONS).slice(0, 10);
  // The chosen icon always stays in view.
  return list.includes(current) || !(current in TRACKER_ICONS) ? list : [...list.slice(0, 9), current];
}
