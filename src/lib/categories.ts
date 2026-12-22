import type { ActivityType, Category, PracticeKind } from "./types";

export const CATEGORIES: Category[] = ["guitar", "code", "reading", "life"];

export const CATEGORY_META: Record<
  Category,
  { label: string; href: string; color: string; tint: string; ink: string; area: string }
> = {
  guitar: {
    label: "Guitar",
    href: "/music",
    color: "var(--guitar)",
    tint: "var(--guitar-tint)",
    ink: "var(--guitar-ink)",
    area: "Music",
  },
  code: {
    label: "Code",
    href: "/code",
    color: "var(--code)",
    tint: "var(--code-tint)",
    ink: "var(--code-ink)",
    area: "Code",
  },
  reading: {
    label: "Reading",
    href: "/reading",
    color: "var(--reading)",
    tint: "var(--reading-tint)",
    ink: "var(--reading-ink)",
    area: "Reading",
  },
  life: {
    label: "Life",
    href: "/life",
    color: "var(--life)",
    tint: "var(--life-tint)",
    ink: "var(--life-ink)",
    area: "Life",
  },
};

export const TYPE_CATEGORY: Record<ActivityType, Category> = {
  guitar: "guitar",
  singing: "guitar",
  coding: "code",
  ship: "code",
  reading: "reading",
  sleep: "life",
  water: "life",
  walk: "life",
  mood: "life",
  little: "life",
};

export const TYPE_LABEL: Record<ActivityType, string> = {
  guitar: "Guitar practice",
  singing: "Singing practice",
  coding: "Deep work",
  ship: "Shipped",
  reading: "Reading",
  sleep: "Sleep",
  water: "Water",
  walk: "Walk",
  mood: "Check-in",
  little: "Little thing",
};

export const TIMER_META: Record<PracticeKind, { label: string; type: ActivityType; category: Category }> = {
  guitar: { label: "Guitar practice", type: "guitar", category: "guitar" },
  singing: { label: "Singing practice", type: "singing", category: "guitar" },
  coding: { label: "Deep work", type: "coding", category: "code" },
  reading: { label: "Reading", type: "reading", category: "reading" },
};

/** What completing a task of each category logs. */
export const TASK_TYPE: Record<Category, ActivityType> = {
  guitar: "guitar",
  code: "coding",
  reading: "reading",
  life: "little",
};
