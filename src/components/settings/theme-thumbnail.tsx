"use client";

import { useId } from "react";
import { ALWAYS_NIGHT, sceneIsDark, scenePalette } from "@/components/scene/palette";
import { ProgressRing } from "@/components/ui/progress-ring";
import type { SceneTime } from "@/lib/hooks";
import type { ThemeId } from "@/lib/types";

/**
 * A small, honest preview of a theme: its hero scene at the given hour and one
 * tracker card, drawn with the theme's own colors, faces, card style and ring.
 * The frame wears `data-theme`, so the real tokens apply inside it.
 */
export function ThemeThumbnail({ theme, time, rainy = false, className }: { theme: ThemeId; time: SceneTime; rainy?: boolean; className?: string }) {
  const t = ALWAYS_NIGHT.has(theme) ? "night" : time;
  const p = scenePalette(theme, t, rainy);
  const dark = sceneIsDark(theme, t, rainy);
  const raw = useId();
  const id = `th${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const scrim = dark ? "var(--scene-dark-scrim)" : "var(--scene-light-scrim)";

  return (
    <span data-theme={theme} aria-hidden className={`flex flex-col gap-1.5 bg-[var(--bg)] p-2 font-sans text-ink ${className ?? ""}`}>
      <span className="relative block h-[64px] overflow-hidden" style={{ borderRadius: "calc(var(--hero-radius) * 0.34)" }}>
        <svg viewBox="0 0 160 64" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id={`${id}-sky`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={p.sky[0]} />
              <stop offset="0.45" stopColor={p.sky[1]} />
              <stop offset="0.72" stopColor={p.sky[2]} />
              <stop offset="1" stopColor={p.sky[3]} />
            </linearGradient>
            <linearGradient id={`${id}-scrim`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" style={{ stopColor: scrim, stopOpacity: 0.8 }} />
              <stop offset="0.55" style={{ stopColor: scrim, stopOpacity: 0 }} />
            </linearGradient>
            <pattern id={`${id}-dots`} width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
              <circle cx="1.6" cy="1.6" r="0.75" fill="#2c4fd6" />
            </pattern>
          </defs>
          <rect width="160" height="64" fill={`url(#${id}-sky)`} />
          {p.stars > 0 && (
            <g fill="#fff8ec" opacity={p.stars}>
              {[
                [14, 8],
                [30, 16],
                [72, 6],
                [96, 14],
                [104, 4],
                [142, 22],
              ].map(([x, y]) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" />
              ))}
            </g>
          )}
          {p.sun ? (
            <g>
              <circle cx="128" cy="15" r="13" fill={p.sun.glow} opacity="0.45" />
              <circle cx="128" cy="15" r="6.5" fill={p.sun.color} />
            </g>
          ) : (
            p.moon > 0 && <circle cx="130" cy="13" r="5" fill="#fff3d1" opacity={p.moon} />
          )}
          {theme === "observatory" && (
            <g stroke="#9d8cff" strokeOpacity="0.7" strokeWidth="0.7" fill="#f5efd7">
              <polyline points="86,10 96,17 106,11 116,18" fill="none" />
              <circle cx="86" cy="10" r="1.2" />
              <circle cx="96" cy="17" r="1.2" />
              <circle cx="106" cy="11" r="1.2" />
              <circle cx="116" cy="18" r="1" fill="none" stroke="#a9acd0" />
            </g>
          )}
          <path d="M0 36 C 30 28 50 30 80 33 C 110 36 130 26 160 29 V64 H0 Z" fill={p.far1} />
          <path d="M0 42 C 40 36 80 40 120 38 C 140 37 150 36 160 37 V64 H0 Z" fill={p.mid} />
          <ellipse cx="120" cy="46" rx="34" ry="3.6" fill={p.water[0]} />
          {theme === "tidepool" && <ellipse cx="122" cy="46" rx="12" ry="1.6" fill="none" stroke="#fff" strokeWidth="0.6" opacity="0.7" />}
          <path d="M0 50 C 40 44 90 46 160 48 V64 H0 Z" fill={p.near} />
          <path d="M0 57 C 50 54 110 56 160 54 V64 H0 Z" fill={p.front} />
          {theme === "felt" && (
            <g fill="none" stroke="#fffaf0" strokeOpacity="0.7" strokeWidth="0.7" strokeDasharray="2.4 2">
              <path d="M0 39 C 30 31 50 33 80 36 C 110 39 130 29 160 32" />
              <path d="M0 53 C 40 47 90 49 160 51" />
            </g>
          )}
          <rect x="54" y="28" width="2.2" height="18" fill={p.trunk} />
          <circle cx="48" cy="27" r="6.5" fill={p.canopy[0]} />
          <circle cx="61" cy="27" r="6.5" fill={p.canopy[2]} />
          <circle cx="55" cy="22" r="8.5" fill={p.canopy[1]} />
          {theme === "greenhouse" && (
            <g stroke="#0a120d" strokeOpacity="0.6" strokeWidth="1.4" fill="none">
              <path d="M0 14 Q 80 -8 160 14" />
              <line x1="40" y1="6" x2="40" y2="64" />
              <line x1="100" y1="3" x2="100" y2="64" />
              <line x1="0" y1="30" x2="160" y2="30" />
            </g>
          )}
          {theme === "riso" && <rect width="160" height="64" fill={`url(#${id}-dots)`} opacity="0.22" style={{ mixBlendMode: "multiply" }} />}
          <rect width="160" height="64" fill={`url(#${id}-scrim)`} />
        </svg>
        <span
          className="display absolute left-2 top-2 text-[14px] leading-none"
          style={{ color: dark ? "var(--scene-dark-ink)" : "var(--scene-light-ink)" }}
        >
          Good day
        </span>
      </span>
      <span className="card flex items-center gap-2 px-2 py-1.5" style={{ borderRadius: "calc(var(--card-radius) * 0.42)", outlineOffset: -4 }}>
        <ProgressRing theme={theme} value={0.62} color="#f6b17a" size={30} stroke={3.5} label="" />
        <span className="min-w-0 flex-1">
          <span className="display block truncate text-[12px] leading-tight">Guitar</span>
          <span className="mt-1 block h-1 w-3/4 rounded-full bg-well-strong" />
        </span>
      </span>
    </span>
  );
}
