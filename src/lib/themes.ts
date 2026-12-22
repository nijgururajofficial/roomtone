import { useSyncExternalStore } from "react";
import { timeOfDay } from "@/lib/dates";
import { THEME_IDS, type ThemeId, type ThemePref } from "@/lib/types";

export type ThemeMeta = {
  label: string;
  hint: string;
  /** Dark rooms use the dark tracker tints and keep light text. */
  dark: boolean;
  /** The browser's toolbar color, matching the page background. */
  chrome: string;
};

export const THEMES: Record<ThemeId, ThemeMeta> = {
  cream: {
    label: "Cream",
    hint: "Soft paper and plum ink. The original.",
    dark: false,
    chrome: "#fff8ee",
  },
  plum: {
    label: "Plum night",
    hint: "Lavender dark, easy on tired eyes.",
    dark: true,
    chrome: "#2b2135",
  },
  tape: {
    label: "Tape Deck",
    hint: "Your day as a mixtape: putty, paper labels, signal orange.",
    dark: false,
    chrome: "#d9d3c7",
  },
  greenhouse: {
    label: "Night Greenhouse",
    hint: "Moss glass and lamplight. Everything you tend, grows.",
    dark: true,
    chrome: "#131d17",
  },
  riso: {
    label: "Riso Zine",
    hint: "Two inks on newsprint, a little off-register.",
    dark: false,
    chrome: "#ecebe5",
  },
  observatory: {
    label: "Observatory",
    hint: "A midnight sky where every habit is a planet.",
    dark: true,
    chrome: "#0d1230",
  },
  felt: {
    label: "Felt & Stitch",
    hint: "Soft felt patches with the stitches showing.",
    dark: false,
    chrome: "#dde4ee",
  },
  tidepool: {
    label: "Tidepool",
    hint: "Sea glass, foam and coral, filling up little by little.",
    dark: false,
    chrome: "#d6ebe4",
  },
};

/**
 * How the picker groups the rooms. Light and Dark are the calm everyday
 * choices; Expressive holds the louder looks, offered but never featured.
 */
export const THEME_GROUPS: { id: "light" | "dark" | "expressive"; label: string; lead: string; themes: ThemePref[] }[] = [
  { id: "light", label: "Light", lead: "Soft, bright rooms for the day.", themes: ["cream", "felt", "tidepool", "sky"] },
  { id: "dark", label: "Dark", lead: "Low light for evenings and tired eyes.", themes: ["greenhouse", "observatory", "plum"] },
  { id: "expressive", label: "Expressive", lead: "Bolder looks for a change of pace.", themes: ["tape", "riso"] },
];

/** Every choice, in picker order: the default first. */
export const THEME_CHOICES: ThemePref[] = THEME_GROUPS.flatMap((g) => g.themes);

export const isThemeId = (x: unknown): x is ThemeId => typeof x === "string" && (THEME_IDS as readonly string[]).includes(x);

export function resolveTheme(pref: ThemePref, now: Date): ThemeId {
  if (pref === "sky") return timeOfDay(now) === "night" ? "plum" : "cream";
  return pref;
}

/**
 * The values the first database migration allows. Until the themes migration
 * runs, a newer theme is stored as its closest original: dark rooms as Plum,
 * light rooms as Cream.
 */
export const ORIGINAL_THEMES = new Set<string>(["cream", "plum", "sky"]);
export function originalTheme(pref: ThemePref): "cream" | "plum" | "sky" {
  if (ORIGINAL_THEMES.has(pref)) return pref as "cream" | "plum" | "sky";
  return THEMES[pref as ThemeId].dark ? "plum" : "cream";
}

/** The server's original theme stands in for this device's newer pick: keep the pick. */
export function keepDeviceTheme(device: ThemePref, server: ThemePref): ThemePref {
  return !ORIGINAL_THEMES.has(device) && originalTheme(device) === server ? device : server;
}

/* ------------------------------------------------------------------ */
/* The theme on screen                                                  */
/* ------------------------------------------------------------------ */

// ThemeSync writes data-theme on <html>; everything else reads it from there,
// so the boot script, the setting and the components never disagree.
const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!observer) {
    observer = new MutationObserver(() => listeners.forEach((l) => l()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) {
      observer?.disconnect();
      observer = null;
    }
  };
}

function read(): ThemeId {
  const t = document.documentElement.dataset.theme;
  return isThemeId(t) ? t : "cream";
}

/** The theme being shown right now ("sky" already resolved to Cream or Plum). */
export function useActiveTheme(): ThemeId {
  return useSyncExternalStore(subscribe, read, () => "cream");
}
