import type { SceneTime } from "@/lib/hooks";
import type { ThemeId } from "@/lib/types";

export type ScenePalette = {
  sky: [string, string, string, string];
  far2: string;
  far1: string;
  mid: string;
  trees: string;
  near: string;
  meadow: string;
  front: string;
  canopy: [string, string, string];
  blossom: string;
  trunk: string;
  water: [string, string];
  haze: string;
  cloud: string;
  cloudOpacity: number;
  stars: number;
  moon: number;
  /** Where the moon sits: low and pale in the morning, rising at golden hour, high at night. */
  moonAt: { x: number; y: number };
  sun: { x: number; y: number; r: number; color: string; glow: string } | null;
  dim: boolean;
};

export const PALETTES: Record<SceneTime | "rainy", ScenePalette> = {
  morning: {
    sky: ["#bcd0f1", "#d9e1f5", "#f5e0dc", "#fcebd6"],
    far2: "#d6d2ee",
    far1: "#c3bde3",
    mid: "#b6c9a9",
    trees: "#a395c4",
    near: "#a9c998",
    meadow: "#a3c48f",
    front: "#97b984",
    canopy: ["#8eac80", "#a8c393", "#c8d8a8"],
    blossom: "#f6c6c8",
    trunk: "#7a6470",
    water: ["#dde6f5", "#f3e3e4"],
    haze: "#fff1e4",
    cloud: "#ffffff",
    cloudOpacity: 0.75,
    stars: 0,
    moon: 0.25,
    moonAt: { x: 1060, y: 92 },
    sun: { x: 250, y: 190, r: 34, color: "#fff4d8", glow: "#ffe7bf" },
    dim: false,
  },
  afternoon: {
    sky: ["#9fb8ea", "#c4d2f2", "#ece4ef", "#fbebdd"],
    far2: "#cfd3f0",
    far1: "#b8bee6",
    mid: "#adc6a0",
    trees: "#9690c0",
    near: "#a2c790",
    meadow: "#9cc388",
    front: "#90b77e",
    canopy: ["#86aa7a", "#a1c28c", "#bdd59f"],
    blossom: "#f3c2cb",
    trunk: "#75606c",
    water: ["#bcd0f2", "#e7e4f2"],
    haze: "#f8f2ef",
    cloud: "#ffffff",
    cloudOpacity: 0.82,
    stars: 0,
    moon: 0,
    moonAt: { x: 900, y: 132 },
    sun: { x: 1010, y: 110, r: 30, color: "#fffaea", glow: "#fff0cf" },
    dim: false,
  },
  golden: {
    sky: ["#8c86cb", "#bb9fd0", "#eeb2a6", "#f9d6a4"],
    far2: "#ccb5df",
    far1: "#b59fd1",
    mid: "#a9b39d",
    trees: "#8c76ad",
    near: "#a2bd8d",
    meadow: "#9dba85",
    front: "#90ae7b",
    canopy: ["#879f79", "#a2b689", "#c3c79a"],
    blossom: "#f4b9b4",
    trunk: "#6e5a6e",
    water: ["#f4c8ae", "#c8b5de"],
    haze: "#f8d6b8",
    cloud: "#fbd8cf",
    cloudOpacity: 0.6,
    stars: 0.55,
    moon: 0.9,
    moonAt: { x: 1000, y: 240 },
    sun: { x: 640, y: 300, r: 30, color: "#ffe6bd", glow: "#ffc48f" },
    dim: false,
  },
  night: {
    sky: ["#2a2350", "#463a6e", "#7c6597", "#b98ba6"],
    far2: "#6c5c95",
    far1: "#5b4d82",
    mid: "#56637a",
    trees: "#4a3f6a",
    near: "#4f6b5d",
    meadow: "#4a6656",
    front: "#42604f",
    canopy: ["#3e5855", "#4e6a61", "#627d6d"],
    blossom: "#b48aa8",
    trunk: "#3e3148",
    water: ["#7c6a9e", "#4a3f6e"],
    haze: "#9a7aa8",
    cloud: "#8c7aae",
    cloudOpacity: 0.35,
    stars: 1,
    moon: 1,
    moonAt: { x: 900, y: 132 },
    sun: null,
    dim: true,
  },
  rainy: {
    sky: ["#8e95b5", "#a9afc8", "#c8c7d7", "#dcd3da"],
    far2: "#b6b4cf",
    far1: "#a3a2c2",
    mid: "#9fb09a",
    trees: "#8a83a8",
    near: "#95b088",
    meadow: "#8fab83",
    front: "#86a27a",
    canopy: ["#7c9677", "#93a986", "#a9bb98"],
    blossom: "#e3b9c3",
    trunk: "#62535f",
    water: ["#b5bbd3", "#cfc8d8"],
    haze: "#e3dde4",
    cloud: "#e9e6f0",
    cloudOpacity: 0.9,
    stars: 0,
    moon: 0,
    moonAt: { x: 900, y: 132 },
    sun: null,
    dim: false,
  },
};

/** Where the camera looks. minWidth keeps that much meadow in view on tall frames by revealing more sky above. */
export type Focus = { x: number; y: number; width: number; minWidth?: number };

export const FOCUS: Record<string, Focus> = {
  hero: { x: 680, y: 420, width: 1200, minWidth: 820 },
  music: { x: 470, y: 470, width: 560 },
  code: { x: 640, y: 500, width: 520 },
  reading: { x: 950, y: 560, width: 560 },
  life: { x: 760, y: 470, width: 1200 },
  journal: { x: 900, y: 200, width: 1000 },
  plan: { x: 600, y: 420, width: 1200 },
};

export const SCENE_W = 1200;
export const SCENE_H = 700;

export function computeViewBox(w: number, h: number, f: Focus) {
  if (!w || !h) return `0 0 ${SCENE_W} ${SCENE_H}`;
  const aspect = w / h;
  let vw = Math.min(f.width, SCENE_W);
  let vh = vw / aspect;
  if (vh > SCENE_H) {
    vw = Math.max(SCENE_H * aspect, Math.min(f.minWidth ?? 0, vw));
    vh = vw / aspect;
  }
  if (vw > SCENE_W) {
    vw = SCENE_W;
    vh = vw / aspect;
  }
  const x0 = Math.min(Math.max(f.x - vw / 2, 0), SCENE_W - vw);
  // Taller than the scene: anchor the ground to the bottom and let the sky continue upward.
  const y0 = vh > SCENE_H ? SCENE_H - vh : Math.min(Math.max(f.y - vh / 2, 0), SCENE_H - vh);
  return `${x0.toFixed(1)} ${y0.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
}

/* ------------------------------------------------------------------ */
/* The meadow in the other rooms                                        */
/* ------------------------------------------------------------------ */

type ThemedScene = { day: ScenePalette; night: ScenePalette };

const quietNight = { cloudOpacity: 0.3, stars: 1, moon: 1, moonAt: { x: 900, y: 132 }, sun: null, dim: true } as const;

/** Cream and Plum use the meadow's own palettes; each other room repaints it. */
export const THEME_SCENES: Partial<Record<ThemeId, ThemedScene>> = {
  tape: {
    day: {
      sky: ["#e7b593", "#efcaa9", "#f3dcc3", "#efe3d0"],
      far2: "#d6b59b",
      far1: "#c7a189",
      mid: "#aab397",
      trees: "#8d7868",
      near: "#b3b68d",
      meadow: "#a7ab82",
      front: "#999f76",
      canopy: ["#8d9870", "#a6ab83", "#c1c098"],
      blossom: "#f0a07a",
      trunk: "#5b4a3e",
      water: ["#9cc4bf", "#dacfbf"],
      haze: "#f3e1ca",
      cloud: "#fff7ea",
      cloudOpacity: 0.7,
      stars: 0,
      moon: 0,
      moonAt: { x: 900, y: 132 },
      sun: { x: 300, y: 200, r: 40, color: "#f6a26b", glow: "#f2b48a" },
      dim: false,
    },
    night: {
      ...quietNight,
      sky: ["#1f1b2a", "#3a2c36", "#6b4436", "#a55a3a"],
      far2: "#5a4048",
      far1: "#4b3940",
      mid: "#4f5446",
      trees: "#3a2f35",
      near: "#4c5a44",
      meadow: "#46533f",
      front: "#3f4b39",
      canopy: ["#3c4a3b", "#4b5a47", "#5e6b55"],
      blossom: "#c0785a",
      trunk: "#2e2523",
      water: ["#7a5a50", "#3a3036"],
      haze: "#8a5a48",
      cloud: "#6a4a48",
    },
  },
  greenhouse: {
    // A dark room: night all day, seen through fogged glass.
    day: {
      ...quietNight,
      sky: ["#0b130e", "#142019", "#1d2e23", "#2a3d2f"],
      far2: "#1f3326",
      far1: "#1a2c20",
      mid: "#24382a",
      trees: "#16241b",
      near: "#2f4a35",
      meadow: "#2b4531",
      front: "#263e2c",
      canopy: ["#2f4d35", "#3f6444", "#557a52"],
      blossom: "#f2a7bb",
      trunk: "#2a2320",
      water: ["#2c4a3c", "#1a2a22"],
      haze: "#3a5a44",
      cloud: "#3b5244",
      cloudOpacity: 0.2,
      stars: 0.6,
      moonAt: { x: 980, y: 110 },
    },
    night: {
      ...quietNight,
      sky: ["#0b130e", "#142019", "#1d2e23", "#2a3d2f"],
      far2: "#1f3326",
      far1: "#1a2c20",
      mid: "#24382a",
      trees: "#16241b",
      near: "#2f4a35",
      meadow: "#2b4531",
      front: "#263e2c",
      canopy: ["#2f4d35", "#3f6444", "#557a52"],
      blossom: "#f2a7bb",
      trunk: "#2a2320",
      water: ["#2c4a3c", "#1a2a22"],
      haze: "#3a5a44",
      cloud: "#3b5244",
      cloudOpacity: 0.2,
      stars: 0.6,
      moonAt: { x: 980, y: 110 },
    },
  },
  riso: {
    day: {
      sky: ["#f8c6de", "#f5dbe7", "#eeebe6", "#ecebe5"],
      far2: "#a9b8f0",
      far1: "#8b9ee8",
      mid: "#ff9fcb",
      trees: "#2c4fd6",
      near: "#a6b3ee",
      meadow: "#8f9fe8",
      front: "#7084de",
      canopy: ["#ff6fb3", "#ff8fc4", "#ffb3d6"],
      blossom: "#2c4fd6",
      trunk: "#1c1c28",
      water: ["#c8d1f5", "#f6c3dc"],
      haze: "#f4eef0",
      cloud: "#ffffff",
      cloudOpacity: 0.85,
      stars: 0,
      moon: 0,
      moonAt: { x: 900, y: 132 },
      sun: { x: 260, y: 190, r: 46, color: "#ff4fa3", glow: "#ff9fcb" },
      dim: false,
    },
    night: {
      ...quietNight,
      sky: ["#1c1c3a", "#2c2f6a", "#5a3a8a", "#a34f9a"],
      far2: "#3a3f8a",
      far1: "#2c3478",
      mid: "#7a3a8a",
      trees: "#1c1c3a",
      near: "#3a4a9a",
      meadow: "#33438c",
      front: "#2c3a80",
      canopy: ["#8a2f78", "#a23f8c", "#c25aa4"],
      blossom: "#ff4fa3",
      trunk: "#14142a",
      water: ["#5a4a9a", "#2c2f6a"],
      haze: "#7a4a9a",
      cloud: "#6a5aa0",
    },
  },
  observatory: {
    // A dark room: the sky stays out all day.
    day: {
      ...quietNight,
      sky: ["#060818", "#0d1230", "#1a2258", "#2c2f6e"],
      far2: "#1e2660",
      far1: "#171e50",
      mid: "#1d2348",
      trees: "#0f1434",
      near: "#1b2148",
      meadow: "#171c40",
      front: "#121735",
      canopy: ["#1c2550", "#263066", "#33407c"],
      blossom: "#9d8cff",
      trunk: "#0b0e26",
      water: ["#2c3478", "#121735"],
      haze: "#2c2f6e",
      cloud: "#3a4080",
      cloudOpacity: 0.15,
      moonAt: { x: 1000, y: 100 },
    },
    night: {
      ...quietNight,
      sky: ["#060818", "#0d1230", "#1a2258", "#2c2f6e"],
      far2: "#1e2660",
      far1: "#171e50",
      mid: "#1d2348",
      trees: "#0f1434",
      near: "#1b2148",
      meadow: "#171c40",
      front: "#121735",
      canopy: ["#1c2550", "#263066", "#33407c"],
      blossom: "#9d8cff",
      trunk: "#0b0e26",
      water: ["#2c3478", "#121735"],
      haze: "#2c2f6e",
      cloud: "#3a4080",
      cloudOpacity: 0.15,
      moonAt: { x: 1000, y: 100 },
    },
  },
  felt: {
    day: {
      sky: ["#bfd0ea", "#cfdcef", "#dfe6f0", "#e8ecf2"],
      far2: "#c3d7b6",
      far1: "#a9c79a",
      mid: "#93b582",
      trees: "#4f6e2c",
      near: "#7fa56a",
      meadow: "#73995e",
      front: "#6b8a3f",
      canopy: ["#4f6e2c", "#6b8a3f", "#86a95c"],
      blossom: "#b4416a",
      trunk: "#7a5a3a",
      water: ["#a9c3e6", "#c8d6ec"],
      haze: "#eef1f4",
      cloud: "#f7f4ee",
      cloudOpacity: 0.95,
      stars: 0,
      moon: 0,
      moonAt: { x: 900, y: 132 },
      sun: { x: 1000, y: 110, r: 40, color: "#e3b23c", glow: "#f2d27a" },
      dim: false,
    },
    night: {
      ...quietNight,
      sky: ["#2a2a4a", "#3d3d66", "#5b5a86", "#7d7aa0"],
      far2: "#4a5a5a",
      far1: "#3f5150",
      mid: "#3e5a44",
      trees: "#2a3a24",
      near: "#3c5a38",
      meadow: "#365234",
      front: "#304a2e",
      canopy: ["#2f4a2a", "#3d5c34", "#4f7040"],
      blossom: "#c25a80",
      trunk: "#3e3028",
      water: ["#5b5a86", "#3d3d66"],
      haze: "#6a6a90",
      cloud: "#8a88aa",
      cloudOpacity: 0.4,
      stars: 0.9,
    },
  },
  tidepool: {
    day: {
      sky: ["#a8d8d2", "#c4e6e0", "#e2f1ea", "#f1ece0"],
      far2: "#9fd0d4",
      far1: "#7fc0c4",
      mid: "#e2d3b4",
      trees: "#6fa69a",
      near: "#ead9bb",
      meadow: "#e2cfa9",
      front: "#d8c39a",
      canopy: ["#5a9a8c", "#74b3a4", "#94c9b9"],
      blossom: "#e8735a",
      trunk: "#7a6a5a",
      water: ["#6fc1b3", "#3a9e93"],
      haze: "#f5faf7",
      cloud: "#ffffff",
      cloudOpacity: 0.85,
      stars: 0,
      moon: 0.2,
      moonAt: { x: 1060, y: 92 },
      sun: { x: 260, y: 190, r: 34, color: "#fff6d8", glow: "#f4c95a" },
      dim: false,
    },
    night: {
      ...quietNight,
      sky: ["#0e2a30", "#143a40", "#225058", "#3a6a6a"],
      far2: "#1e4a50",
      far1: "#183f45",
      mid: "#5a5a50",
      trees: "#123236",
      near: "#6a6050",
      meadow: "#5f5646",
      front: "#544c3e",
      canopy: ["#1e4a46", "#2a5c56", "#3a706a"],
      blossom: "#e8735a",
      trunk: "#3a3028",
      water: ["#2f8f86", "#143a40"],
      haze: "#3a6a6a",
      cloud: "#4a7070",
    },
  },
};

/** Dark rooms keep their night sky all day. */
export const ALWAYS_NIGHT = new Set<ThemeId>(["greenhouse", "observatory"]);

export function scenePalette(theme: ThemeId, time: SceneTime, rainy: boolean): ScenePalette {
  const themed = THEME_SCENES[theme];
  if (!themed) return PALETTES[rainy ? "rainy" : time];
  const base = time === "night" ? themed.night : themed.day;
  return rainy ? { ...base, sun: null, cloudOpacity: Math.max(base.cloudOpacity, 0.85), stars: 0 } : base;
}

/** Whether words over the scene need the light ink: the dark rooms always, the rest after dark. */
export function sceneIsDark(theme: ThemeId, time: SceneTime, rainy: boolean) {
  if (ALWAYS_NIGHT.has(theme)) return true;
  // The other rooms keep their night palette in the rain; the meadow's rain is pale.
  if (THEME_SCENES[theme]) return time === "night";
  return time === "night" && !rainy;
}
