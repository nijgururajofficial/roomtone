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
  /** A small sample of the room for the picker. */
  preview: { bg: string; card: string; ink: string; accents: [string, string, string]; font: string };
};

export const THEMES: Record<ThemeId, ThemeMeta> = {
  cream: {
    label: "Cream",
    hint: "Soft paper and plum ink. The original.",
    dark: false,
    chrome: "#fff8ee",
    preview: { bg: "#fff8ee", card: "#fffbf3", ink: "#4b2e4f", accents: ["#f6b17a", "#b8a7e8", "#9dbe9c"], font: "var(--font-fraunces)" },
  },
  plum: {
    label: "Plum night",
    hint: "Lavender dark, easy on tired eyes.",
    dark: true,
    chrome: "#2b2135",
    preview: { bg: "#2b2135", card: "#3a2a48", ink: "#f7ecf2", accents: ["#f6b17a", "#b8a7e8", "#e8a0a8"], font: "var(--font-fraunces)" },
  },
  tape: {
    label: "Tape Deck",
    hint: "Your day as a mixtape: putty, paper labels, signal orange.",
    dark: false,
    chrome: "#d9d3c7",
    preview: { bg: "#d9d3c7", card: "#f6f2e8", ink: "#26211d", accents: ["#d9502a", "#2d6f6b", "#f6b17a"], font: "var(--font-archivo)" },
  },
  greenhouse: {
    label: "Night Greenhouse",
    hint: "Moss glass and lamplight. Everything you tend, grows.",
    dark: true,
    chrome: "#131d17",
    preview: { bg: "#131d17", card: "#1c2a21", ink: "#edf3e8", accents: ["#8cc084", "#f2b45a", "#f2a7bb"], font: "var(--font-young-serif)" },
  },
  riso: {
    label: "Riso Zine",
    hint: "Two inks on newsprint, a little off-register.",
    dark: false,
    chrome: "#ecebe5",
    preview: { bg: "#ecebe5", card: "#f7f6f1", ink: "#1c1c28", accents: ["#ff4fa3", "#2c4fd6", "#1c1c28"], font: "var(--font-bricolage)" },
  },
  observatory: {
    label: "Observatory",
    hint: "A midnight sky where every habit is a planet.",
    dark: true,
    chrome: "#0d1230",
    preview: { bg: "#0d1230", card: "#151c46", ink: "#ecebf7", accents: ["#f5efd7", "#9d8cff", "#ff8f7a"], font: "var(--font-unbounded)" },
  },
  felt: {
    label: "Felt & Stitch",
    hint: "Soft felt patches with the stitches showing.",
    dark: false,
    chrome: "#dde4ee",
    preview: { bg: "#dde4ee", card: "#f4efe6", ink: "#2d2a3e", accents: ["#e3b23c", "#b4416a", "#6b8a3f"], font: "var(--font-fredoka)" },
  },
  tidepool: {
    label: "Tidepool",
    hint: "Sea glass, foam and coral, filling up little by little.",
    dark: false,
    chrome: "#d6ebe4",
    preview: { bg: "#d6ebe4", card: "#f5faf7", ink: "#0e3d3a", accents: ["#3a9e93", "#e8735a", "#ead9bb"], font: "var(--font-gloock)" },
  },
};

/** What the picker offers, in order: the default first. */
export const THEME_CHOICES: ThemePref[] = ["cream", "plum", "sky", "tape", "greenhouse", "riso", "observatory", "felt", "tidepool"];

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
