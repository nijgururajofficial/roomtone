import type { SceneTime } from "@/lib/hooks";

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
