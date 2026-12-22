"use client";

import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import type { SceneState } from "@/lib/hooks";
import type { Area, SceneEffect } from "@/lib/types";
import { clamp, cn, mulberry32 } from "@/lib/utils";
import { useActiveTheme } from "@/lib/themes";
import type { ThemeId } from "@/lib/types";
import { ALWAYS_NIGHT, computeViewBox, FOCUS, scenePalette, type Focus, type ScenePalette } from "./palette";

/* ------------------------------------------------------------------ */
/* Deterministic scatter: stars, flowers, fireflies, rain               */
/* ------------------------------------------------------------------ */

const starRand = mulberry32(7);
const STARS = Array.from({ length: 58 }, () => ({
  x: starRand() * 1200,
  y: starRand() * 330,
  r: 0.6 + starRand() * 1.3,
  dur: 2.5 + starRand() * 4,
  delay: -starRand() * 6,
}));

const groundY = (x: number) =>
  x < 470 ? 482 + 18 * ((x - 200) / 270) ** 2 : x < 900 ? 500 + (36 * (x - 470)) / 430 : 536 - (24 * (x - 900)) / 340;

const blocked = (x: number, y: number) =>
  (x > 845 && x < 1066 && y > 540 && y < 636) ||
  (x > 530 && x < 705 && y > 490 && y < 612) ||
  (x > 392 && x < 506 && y > 380 && y < 620) ||
  (x > 540 && x < 766 && y > 584 && y < 642);

const FLOWER_COLORS = ["#f6b17a", "#e8a0a8", "#b8a7e8", "#fff4e2", "#f7c8d0", "#ffffff", "#f3c98b"];
const flowerRand = mulberry32(42);
const FLOWERS: { x: number; y: number; s: number; c: string; rot: number }[] = [];
while (FLOWERS.length < 64) {
  const x = -10 + flowerRand() * 1220;
  const y = groundY(x) + 12 + flowerRand() ** 0.8 * (700 - groundY(x) - 14);
  if (blocked(x, y)) continue;
  FLOWERS.push({
    x,
    y,
    s: 0.5 + ((y - 480) / 220) * 0.95,
    c: FLOWER_COLORS[Math.floor(flowerRand() * FLOWER_COLORS.length)],
    rot: flowerRand() * 72,
  });
}

const tuftRand = mulberry32(99);
const TUFTS = Array.from({ length: 26 }, () => {
  const x = tuftRand() * 1200;
  const y = groundY(x) + 20 + tuftRand() * (690 - groundY(x) - 20);
  return { x, y, s: 0.6 + ((y - 480) / 220) * 0.9 };
}).filter((t) => !blocked(t.x, t.y));

const flyRand = mulberry32(314);
const FIREFLIES = Array.from({ length: 16 }, () => ({
  x: 520 + flyRand() * 230,
  y: 430 + flyRand() * 140,
  fx: (flyRand() - 0.5) * 40,
  fy: -10 - flyRand() * 24,
  delay: -flyRand() * 9,
  blink: 2.4 + flyRand() * 2.4,
}));

const rainRand = mulberry32(512);
const RAIN = Array.from({ length: 80 }, () => ({
  x: rainRand() * 1300,
  y: -40 - rainRand() * 60,
  delay: -rainRand() * 1.2,
  dur: 0.7 + rainRand() * 0.5,
}));

const CLOUDS = [
  { y: 92, s: 1.25, dur: 120, delay: -20, rest: 220 },
  { y: 168, s: 0.85, dur: 150, delay: -85, rest: 660 },
  { y: 54, s: 0.9, dur: 170, delay: -130, rest: 980 },
  { y: 236, s: 0.7, dur: 140, delay: -50, rest: 420 },
];

/** A few bright four-point stars that swell and turn slowly on plum nights. */
const NIGHT_SPARKLES: [number, number, number, number][] = [
  [132, 64, 0.7, 6.5],
  [318, 150, 0.55, 8],
  [742, 46, 0.8, 7.2],
  [1086, 222, 0.6, 9],
  [1150, 70, 0.75, 6.8],
  [560, 206, 0.5, 8.6],
];

/** Daytime pollen that floats lazily over the meadow. */
const moteRand = mulberry32(606);
const MOTES = Array.from({ length: 16 }, () => ({
  x: 80 + moteRand() * 1060,
  y: 340 + moteRand() * 260,
  r: 1.4 + moteRand() * 1.6,
  fx: (moteRand() - 0.5) * 44,
  fy: -14 - moteRand() * 26,
  dur: 8 + moteRand() * 6,
  delay: -moteRand() * 12,
}));

function quadPoint(p0: [number, number], c: [number, number], p2: [number, number], t: number) {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1]] as const;
}

const SWAGS: [[number, number], [number, number], [number, number]][] = [
  [
    [548, 262],
    [636, 352],
    [712, 292],
  ],
  [
    [712, 292],
    [772, 334],
    [828, 240],
  ],
];
const BULBS = SWAGS.flatMap(([p0, c, p2]) => [0.12, 0.27, 0.42, 0.57, 0.72, 0.87].map((t) => quadPoint(p0, c, p2, t)));

type Point = [number, number];

/** Where each area's moment happens: by the guitar, the laptop, the books, the front of the meadow. */
const BURST_AT: Record<Area, Point> = {
  music: [445, 540],
  code: [626, 518],
  reading: [935, 560],
  life: [780, 642],
  health: [300, 600],
  creative: [1080, 600],
  custom: [700, 600],
};
/** Sky effects happen in the sky, wherever the area is. */
const SKY_AT: Point = [700, 170];

const SPARKLE = "M0 -6 C 1 -1 1 -1 6 0 C 1 1 1 1 0 6 C -1 1 -1 1 -6 0 C -1 -1 -1 -1 0 -6 Z";
const NOTE = "M-4.6 1.6 a4.6 3.4 -20 1 0 9.2 -3.2 a4.6 3.4 -20 1 0 -9.2 3.2 Z M3.6 -1 L3.6 -19 C 8 -17 11 -13 10 -8 C 9 -11 6 -13 5.2 -13.4 L5.2 -1 Z";

/* ------------------------------------------------------------------ */
/* Parallax depth wrapper                                              */
/* ------------------------------------------------------------------ */

function Depth({ depth, px, py, children }: { depth: number; px: MotionValue<number>; py: MotionValue<number>; children: ReactNode }) {
  const x = useTransform(px, (v) => v * depth * 1.8);
  const y = useTransform(py, (v) => v * depth * 0.6);
  return <motion.g style={{ x, y }}>{children}</motion.g>;
}

const fillT = (fill: string) => ({ fill, transition: "fill 1.2s ease" });

/* ------------------------------------------------------------------ */
/* Static-ish layers                                                   */
/* ------------------------------------------------------------------ */

const FAR1_TOP =
  "M-40 404 C 60 368 130 346 210 356 C 280 366 330 334 400 324 C 470 316 520 352 600 362 C 680 372 720 334 800 320 C 880 308 940 342 1010 350 C 1080 358 1140 334 1240 326";
const MID_TOP = "M-40 444 C 120 412 260 420 380 432 C 520 446 600 414 720 418 C 840 422 940 440 1060 430 C 1120 425 1170 420 1240 422";
const NEAR_TOP = "M-40 520 C 120 468 300 468 470 500 C 620 528 760 540 900 536 C 1020 532 1120 520 1240 512";
const FRONT_TOP = "M-40 648 C 200 628 420 634 640 650 C 860 666 1040 656 1240 640";

/** Felt: a running stitch just inside a hill's edge. */
function Stitch({ d }: { d: string }) {
  return <path d={d} transform="translate(0 10)" fill="none" stroke="#fffaf0" strokeOpacity="0.6" strokeWidth="2.2" strokeDasharray="8 7" strokeLinecap="round" />;
}

const Hills = memo(function Hills({ p, id, stitch }: { p: ScenePalette; id: string; stitch?: boolean }) {
  return (
    <>
      {/* farthest range */}
      <path
        d="M-40 372 C 40 330 110 300 190 312 C 270 324 320 280 400 270 C 470 262 520 300 600 312 C 690 326 730 282 820 268 C 900 256 950 292 1030 300 C 1110 308 1170 282 1240 276 L1240 470 L-40 470 Z"
        style={{ ...fillT(p.far2), opacity: 0.9 }}
      />
      {/* far range */}
      <path
        d={`${FAR1_TOP} L1240 480 L-40 480 Z`}
        style={fillT(p.far1)}
      />
      {stitch && <Stitch d={FAR1_TOP} />}
      <rect x="-40" y="360" width="1280" height="110" fill={`url(#${id}-haze)`} />
    </>
  );
});

const MidHills = memo(function MidHills({ p, id, stitch }: { p: ScenePalette; id: string; stitch?: boolean }) {
  return (
    <>
      <path d={`${MID_TOP} L1240 540 L-40 540 Z`} style={fillT(p.mid)} />
      {stitch && <Stitch d={MID_TOP} />}
      {/* distant tree clumps */}
      <g style={fillT(p.trees)}>
        {[
          [652, 418, 9],
          [666, 412, 12],
          [682, 415, 10],
          [698, 410, 13],
          [714, 416, 9],
          [730, 412, 11],
          [748, 418, 8],
          [990, 432, 8],
          [1004, 427, 10],
          [1018, 431, 7],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>
      {/* lake */}
      <path
        d="M 520 474 C 640 454 900 448 1240 456 L 1240 522 C 1000 530 760 524 600 508 C 540 502 500 488 520 474 Z"
        fill={`url(#${id}-water)`}
      />
      <g fill="#fff" opacity="0.55">
        {[
          [690, 474, 40],
          [820, 468, 60],
          [960, 480, 46],
          [1090, 470, 54],
          [760, 492, 30],
          [900, 496, 38],
        ].map(([x, y, w], i) => (
          <rect key={i} x={x} y={y} width={w} height="1.6" rx="0.8" className="rt-shimmer" style={{ animationDelay: `${-i * 0.8}s` }} />
        ))}
      </g>
    </>
  );
});

const NearGround = memo(function NearGround({ p, stitch }: { p: ScenePalette; stitch?: boolean }) {
  return (
    <>
      <path d={`${NEAR_TOP} L1240 700 L-40 700 Z`} style={fillT(p.near)} />
      {stitch && <Stitch d={NEAR_TOP} />}
      <path
        d="M-40 590 C 160 560 380 566 600 586 C 820 606 1020 598 1240 576 L1240 700 L-40 700 Z"
        style={{ ...fillT(p.meadow), opacity: 0.9 }}
      />
      <path d={`${FRONT_TOP} L1240 700 L-40 700 Z`} style={fillT(p.front)} />
      {stitch && <Stitch d={FRONT_TOP} />}
      <g stroke={p.front} strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.9">
        {TUFTS.map((t, i) => (
          <path
            key={i}
            transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) scale(${t.s.toFixed(2)})`}
            d="M0 0 q -2 -8 -6 -12 M0 0 q 1 -9 1 -15 M0 0 q 3 -6 8 -9"
            stroke={p.trunk}
            strokeOpacity="0.35"
          />
        ))}
      </g>
    </>
  );
});

const Tree = memo(function Tree({ p, id }: { p: ScenePalette; id: string }) {
  const back: [number, number, number][] = [
    [360, 196, 58],
    [424, 146, 70],
    [504, 116, 78],
    [592, 124, 72],
    [672, 156, 64],
    [742, 196, 52],
    [808, 226, 38],
    [452, 214, 52],
    [560, 196, 60],
    [640, 214, 50],
    [330, 244, 36],
    [520, 74, 48],
    [612, 74, 44],
  ];
  return (
    <g>
      {/* roots + trunk */}
      <path
        d="M 420 552 C 436 540 444 522 448 500 C 454 450 458 400 456 352 C 454 318 446 292 436 268 L 452 262 C 466 292 476 322 480 352 C 498 318 528 290 568 262 L 576 272 C 540 300 512 340 496 388 C 488 432 490 488 502 524 C 508 540 520 548 534 554 C 500 552 460 552 420 552 Z"
        style={fillT(p.trunk)}
      />
      <g stroke={p.trunk} strokeLinecap="round" fill="none" style={{ transition: "stroke 1.2s ease" }}>
        <path d="M 452 300 C 430 252 398 222 356 202" strokeWidth="9" />
        <path d="M 474 330 C 500 262 516 204 516 140" strokeWidth="8" />
        <path d="M 562 268 C 622 240 700 228 828 238" strokeWidth="6.5" />
        <path d="M 640 246 C 660 220 690 202 722 192" strokeWidth="4.5" />
        <path d="M 760 236 C 790 214 812 206 836 204" strokeWidth="3.5" />
      </g>
      {/* bark highlights */}
      <path d="M 466 520 C 470 470 474 420 470 360" stroke="#fff" strokeOpacity="0.12" strokeWidth="3" fill="none" />
      {/* canopy, back to front */}
      <g className="rt-sway" style={{ animationDuration: "11s" }}>
        <g style={fillT(p.canopy[0])}>
          {back.map(([x, y, r], i) => (
            <circle key={i} cx={x + 6} cy={y + 9} r={r} />
          ))}
        </g>
        <g style={fillT(p.canopy[1])}>
          {back.map(([x, y, r], i) => (
            <circle key={i} cx={x - 3} cy={y - 3} r={r * 0.94} />
          ))}
        </g>
        <g style={{ ...fillT(p.canopy[2]), opacity: 0.5 }} filter={`url(#${id}-soft)`}>
          {back.map(([x, y, r], i) => (
            <circle key={i} cx={x - 14} cy={y - 18} r={r * 0.46} />
          ))}
        </g>
        <g style={fillT(p.blossom)} opacity="0.85">
          {back.flatMap(([x, y, r], i) =>
            [0.3, 1.9, 3.6].map((a, j) => (
              <circle key={`${i}-${j}`} cx={x + Math.cos(a + i) * r * 0.62} cy={y + Math.sin(a + i) * r * 0.55} r={2.2} />
            )),
          )}
        </g>
        {/* hanging fringe */}
        <g style={fillT(p.canopy[1])}>
          {[340, 380, 430, 470, 600, 650, 700, 760, 800].map((x, i) => (
            <ellipse key={i} cx={x} cy={262 + (i % 3) * 8} rx="5" ry="9" />
          ))}
        </g>
      </g>
    </g>
  );
});

function StringLights({ level, id }: { level: number; id: string }) {
  return (
    <g>
      {SWAGS.map(([p0, c, p2], i) => (
        <path
          key={i}
          d={`M ${p0[0]} ${p0[1]} Q ${c[0]} ${c[1]} ${p2[0]} ${p2[1]}`}
          stroke="#5d4a5a"
          strokeOpacity="0.55"
          strokeWidth="1.1"
          fill="none"
        />
      ))}
      {BULBS.map(([x, y], i) => (
        <g key={i} className="rt-flicker" style={{ animationDuration: `${4.2 + ((i * 7) % 9) * 0.45}s`, animationDelay: `${-i * 0.8}s` }}>
          <circle
            cx={x}
            cy={y + 4}
            r={13 + level * 8}
            fill={`url(#${id}-bulb)`}
            className="rt-glow"
            style={{ ["--g" as string]: level, opacity: level, animationDelay: `${-i * 0.37}s`, transition: "opacity 1s, r 1s" }}
          />
          <circle cx={x} cy={y + 4} r="2.8" fill="#ffe6a8" opacity={0.55 + level * 0.45} />
        </g>
      ))}
    </g>
  );
}

function Guitar({ id }: { id: string }) {
  return (
    <g transform="translate(428 614) rotate(13)">
      <ellipse cx="0" cy="1" rx="34" ry="5" fill="#2b1f2e" opacity="0.14" />
      <rect x="-4.6" y="-206" width="9.2" height="104" rx="2" fill="#6b4329" />
      <g stroke="#e9d8bf" strokeOpacity="0.55" strokeWidth="0.8">
        {[-188, -172, -158, -146, -135, -125, -116].map((y) => (
          <line key={y} x1="-4.6" x2="4.6" y1={y} y2={y} />
        ))}
      </g>
      <path d="M -6.5 -205 L 6.5 -205 L 7.5 -229 C 7.5 -234 -7.5 -234 -7.5 -229 Z" fill="#5a3721" />
      <g fill="#e9d8bf">
        {[-226, -219, -212].map((y) => (
          <g key={y}>
            <circle cx="-9.5" cy={y} r="1.8" />
            <circle cx="9.5" cy={y} r="1.8" />
          </g>
        ))}
      </g>
      <path
        d="M0 -2 C -30 -2 -38 -26 -34 -44 C -31 -58 -20 -60 -20 -68 C -20 -76 -27 -84 -25 -96 C -22 -110 -10 -114 0 -114 C 10 -114 22 -110 25 -96 C 27 -84 20 -76 20 -68 C 20 -60 31 -58 34 -44 C 38 -26 30 -2 0 -2 Z"
        fill={`url(#${id}-wood)`}
        stroke="#8a5631"
        strokeWidth="1.6"
      />
      <path
        d="M -16 -98 C -12 -106 -4 -108 2 -108"
        stroke="#fff3df"
        strokeOpacity="0.45"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="0" cy="-74" r="12" fill="none" stroke="#8a5631" strokeOpacity="0.7" strokeWidth="1.4" />
      <circle cx="0" cy="-74" r="9" fill="#3b2419" />
      <rect x="-10" y="-31" width="20" height="4.5" rx="2" fill="#5e3b24" />
      <g stroke="#f6ead6" strokeOpacity="0.7" strokeWidth="0.55">
        {[-3, -1.2, 0.6, 2.4].map((x) => (
          <line key={x} x1={x} x2={x * 0.9} y1="-29" y2="-205" />
        ))}
      </g>
    </g>
  );
}

function DeskGlow({ screen, lantern, focused, id }: { screen: number; lantern: number; focused: boolean; id: string }) {
  return (
    <g>
      <circle cx="626" cy="520" r="86" fill={`url(#${id}-screenGlow)`} style={{ opacity: screen * (focused ? 1 : 0.75), transition: "opacity 1s" }} />
      <circle cx="559" cy="528" r="70" fill={`url(#${id}-lantern)`} className="rt-glow" style={{ ["--g" as string]: lantern, opacity: lantern }} />
    </g>
  );
}

function DeskBody() {
  return (
    <g>
      <ellipse cx="614" cy="608" rx="92" ry="7" fill="#2b1f2e" opacity="0.13" />
      <g fill="#9c7253">
        <rect x="560" y="552" width="5" height="44" rx="2" opacity="0.7" />
        <rect x="660" y="552" width="5" height="44" rx="2" opacity="0.7" />
        <rect x="546" y="552" width="6.5" height="54" rx="2.5" />
        <rect x="673" y="552" width="6.5" height="54" rx="2.5" />
      </g>
      <rect x="538" y="543" width="150" height="10" rx="3.5" fill="#c79a72" />
      <rect x="540" y="543" width="146" height="3" rx="1.5" fill="#e1b98f" />
      <rect x="597" y="498" width="58" height="42" rx="3.5" fill="#d7cfe2" />
      <rect x="600" y="501" width="52" height="36" rx="2" fill="#4c3d5e" />
      <path d="M 586 544 L 666 544 L 659 538.5 L 593 538.5 Z" fill="#e4ddeb" />
      <path d="M 551 516 Q 559 502 567 516" stroke="#6b5548" strokeWidth="1.6" fill="none" />
      <path d="M 549 519 L 569 519 L 565.5 512 L 552.5 512 Z" fill="#6b5548" />
      <rect x="550.5" y="519" width="17" height="21" rx="3" fill="#e9cfa6" opacity="0.5" />
      <rect x="548" y="539.5" width="22" height="4" rx="1.6" fill="#6b5548" />
      <path d="M 668 544 L 686 544 L 683.5 530 L 670.5 530 Z" fill="#e8a0a8" />
      <g fill="#8fae80">
        <ellipse cx="672" cy="522" rx="4" ry="9" transform="rotate(-24 672 522)" />
        <ellipse cx="678" cy="518" rx="4" ry="11" />
        <ellipse cx="684" cy="523" rx="4" ry="9" transform="rotate(26 684 523)" />
      </g>
    </g>
  );
}

function DeskLit({ screen, lantern, id }: { screen: number; lantern: number; id: string }) {
  return (
    <g>
      <g style={{ opacity: 0.12 + screen * 0.88, transition: "opacity 1s" }}>
        <rect x="600" y="501" width="52" height="36" rx="2" fill={`url(#${id}-screen)`} />
        <g fill="#8d78c9" opacity="0.8">
          <rect x="605" y="507" width="16" height="2.2" rx="1.1" />
          <rect x="609" y="512" width="24" height="2.2" rx="1.1" fill="#e8a0a8" />
          <rect x="609" y="517" width="18" height="2.2" rx="1.1" />
          <rect x="613" y="522" width="22" height="2.2" rx="1.1" fill="#9dbe9c" />
          <rect x="605" y="527" width="12" height="2.2" rx="1.1" />
        </g>
      </g>
      <g className="rt-flicker" style={{ animationDuration: "3.1s" }}>
        <rect x="550.5" y="519" width="17" height="21" rx="3" fill="#ffd9a0" style={{ opacity: lantern * 0.9, transition: "opacity 1s" }} />
        <ellipse cx="559" cy="530" rx="3" ry="5.2" fill="#fff4cf" style={{ opacity: 0.25 + lantern * 0.75 }} />
      </g>
      <g stroke="#6b5548" strokeWidth="1.2">
        <line x1="550.5" x2="550.5" y1="519" y2="540" />
        <line x1="567.5" x2="567.5" y1="519" y2="540" />
      </g>
    </g>
  );
}

function Blanket() {
  return (
    <g>
      <path
        d="M 546 604 C 590 592 664 594 744 607 C 752 620 742 633 722 637 C 652 642 592 638 552 630 C 538 622 538 612 546 604 Z"
        fill="#cdbde9"
      />
      <g stroke="#f7efff" strokeOpacity="0.75" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M 582 598 C 584 610 584 624 580 636" />
        <path d="M 622 596 C 624 610 624 624 620 638" />
        <path d="M 664 598 C 666 612 666 626 662 639" />
        <path d="M 706 602 C 708 614 707 626 703 637" />
      </g>
      <path d="M 552 630 C 592 638 652 642 722 637" stroke="#b5a3d8" strokeWidth="2" fill="none" />
      <ellipse cx="740" cy="602" rx="25" ry="14.5" fill="#efb5ba" />
      <ellipse cx="734" cy="597" rx="11" ry="4" fill="#fff" opacity="0.35" />
      <ellipse cx="575" cy="610" rx="22" ry="11" fill="#f9dcc0" />
    </g>
  );
}

const BOOK_STYLES = [
  { w: 152, h: 26, c: "#6f527d", dx: 0, rot: 0 },
  { w: 138, h: 24, c: "#8fae8c", dx: 9, rot: -1.6 },
  { w: 146, h: 22, c: "#d7a2b4", dx: 2, rot: 1.3 },
  { w: 134, h: 23, c: "#a9b7e8", dx: 11, rot: -2 },
  { w: 142, h: 22, c: "#e8b58f", dx: 4, rot: 1.1 },
];

function Books({ count, title, progress }: { count: number; title?: string; progress: number }) {
  const styles = BOOK_STYLES.slice(0, count);
  const items = styles.map((b, i) => ({
    ...b,
    y: 627 - styles.slice(0, i + 1).reduce((sum, s) => sum + s.h, 0),
    top: i === count - 1,
  }));
  const label = title ? (title.length > 22 ? `${title.slice(0, 21)}…` : title) : "";
  return (
    <g>
      <ellipse cx="935" cy="628" rx="84" ry="6" fill="#2b1f2e" opacity="0.13" />
      {items.map((b, i) => (
        <g key={i} transform={`translate(${858 + b.dx} ${b.y}) rotate(${b.rot} ${b.w / 2} ${b.h / 2})`}>
          <rect width={b.w} height={b.h} rx="3.5" fill={b.c} />
          <rect x={b.w - 9} y="2.5" width="7" height={b.h - 5} rx="1.5" fill="#f8efe2" />
          <g stroke="#d8cbb6" strokeWidth="0.6">
            <line x1={b.w - 8} x2={b.w - 3} y1={b.h * 0.35} y2={b.h * 0.35} />
            <line x1={b.w - 8} x2={b.w - 3} y1={b.h * 0.6} y2={b.h * 0.6} />
          </g>
          <rect x="8" y="0" width="2.4" height={b.h} fill="#f3d9a4" opacity="0.6" />
          <rect x="13" y="0" width="1.2" height={b.h} fill="#f3d9a4" opacity="0.5" />
          {b.top && label && (
            <text
              x="20"
              y={b.h * 0.68}
              fontSize="10.5"
              fill="#fff8ee"
              style={{ fontFamily: "var(--font-fraunces), Georgia, serif", letterSpacing: "0.02em" }}
            >
              {label}
            </text>
          )}
          {b.top && title && (
            <path
              transform={`translate(${16 + clamp(progress) * (b.w - 40)} ${b.h - 1})`}
              d="M0 0 L6 0 L6 15 L3 11.5 L0 15 Z"
              fill="#e8a0a8"
            />
          )}
        </g>
      ))}
    </g>
  );
}

function TeaBody() {
  return (
    <g>
      <ellipse cx="1030" cy="627" rx="28" ry="5.5" fill="#efe3f0" />
      <path d="M 1047 604 C 1060 604 1060 618 1044 618" stroke="#fff6ee" strokeWidth="3.6" fill="none" />
      <path d="M 1012 600 L 1048 600 C 1047 615 1040 624 1030 624 C 1020 624 1013 615 1012 600 Z" fill="#fff6ee" />
      <path d="M 1013.5 608 L 1046.5 608 L 1045.4 612 L 1014.6 612 Z" fill="#e8a0a8" opacity="0.8" />
      <ellipse cx="1030" cy="601" rx="17.5" ry="3" fill="#c98d5e" />
    </g>
  );
}

function Steam({ water }: { water: number }) {
  const wisps = water > 0 ? Math.min(3, 1 + Math.floor(water * 3)) : 0;
  return (
    <g>
      {Array.from({ length: wisps }, (_, i) => (
        <path
          key={i}
          d={`M ${1022 + i * 8} 594 c -4 -6 4 -10 0 -16 c -4 -6 4 -10 0 -16`}
          stroke="#fff"
          strokeOpacity="0.75"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          className="rt-steam"
          style={{ animationDelay: `${-i * 1.2}s` }}
        />
      ))}
    </g>
  );
}

function Flowers({ count }: { count: number }) {
  const shown = useMemo(() => FLOWERS.slice(0, count).sort((a, b) => a.y - b.y), [count]);
  return (
    <g>
      {shown.map((f) => (
        <g key={`${f.x}-${f.y}`} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${f.s.toFixed(2)})`}>
          <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 14 }}>
            <path d="M0 2 L0 12" stroke="#6f9a6a" strokeWidth="1.3" />
            <ellipse cx="3" cy="9" rx="3" ry="1.4" fill="#7fa878" transform="rotate(-30 3 9)" />
            <g transform={`rotate(${f.rot.toFixed(0)})`} fill={f.c}>
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.4} cy={Math.sin((a * Math.PI) / 180) * 3.4} r="3.1" />
              ))}
            </g>
            <circle r="1.9" fill="#f6cf74" />
          </motion.g>
        </g>
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Bursts that answer a logged activity                                */
/* ------------------------------------------------------------------ */

/*
 * Every burst moves with transform and opacity only: particles are drawn around
 * their own origin and carried into place with x/y, scale and rotate.
 */

const notesRand = mulberry32(21);
const BURST_NOTES = Array.from({ length: 11 }, (_, i) => ({
  dx: (notesRand() - 0.5) * 220,
  rise: 150 + notesRand() * 110,
  sway: (i % 2 ? 1 : -1) * (14 + notesRand() * 22),
  s: 1.2 + notesRand() * 0.7,
  delay: i * 0.08,
}));

/** Notes lift out of the soundhole (or wherever the area is) and drift up, swaying. */
function NotesBurst({ at }: { at: Point }) {
  const [x0, y0] = at;
  return (
    <g fill="#fff3e2" stroke="#c98a5a" strokeOpacity="0.4" strokeWidth="0.6">
      {BURST_NOTES.map((n, i) => (
        <motion.path
          key={i}
          d={NOTE}
          initial={{ x: x0, y: y0, opacity: 0, scale: 0.4, rotate: -12 }}
          animate={{
            x: [x0, x0 + n.dx * 0.45 + n.sway, x0 + n.dx],
            y: [y0, y0 - n.rise * 0.55, y0 - n.rise],
            opacity: [0, 1, 1, 0],
            scale: [0.4, n.s, n.s * 0.9],
            rotate: [-12, 10, -6],
          }}
          transition={{ duration: 2.6, delay: n.delay, ease: "easeOut" }}
        />
      ))}
    </g>
  );
}

const flyBurstRand = mulberry32(77);
const BURST_FLIES = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + flyBurstRand() * 0.5;
  const r0 = 16 + flyBurstRand() * 22;
  const r1 = 80 + flyBurstRand() * 70;
  const mid = (r0 + r1) / 2;
  return {
    x: [Math.cos(a) * r0, Math.cos(a + 0.5) * mid + (flyBurstRand() - 0.5) * 20, Math.cos(a + 0.9) * r1],
    y: [Math.sin(a) * r0 * 0.6, Math.sin(a + 0.5) * mid * 0.6 - 18, Math.sin(a + 0.9) * r1 * 0.55 - 34],
    delay: flyBurstRand() * 0.5,
  };
});

/** Fireflies wake around the laptop, wander outward and blink off. */
function FirefliesBurst({ id, at }: { id: string; at: Point }) {
  const [x0, y0] = at;
  return (
    <g>
      {BURST_FLIES.map((f, i) => (
        <motion.g
          key={i}
          initial={{ x: x0 + f.x[0], y: y0 + f.y[0], opacity: 0 }}
          animate={{ x: f.x.map((v) => x0 + v), y: f.y.map((v) => y0 + v), opacity: [0, 1, 0.35, 1, 0.5, 0] }}
          transition={{ duration: 2.8, delay: f.delay, ease: "easeInOut" }}
        >
          <circle r="15" fill={`url(#${id}-bulb)`} />
          <circle r="3" fill="#fff6c4" />
        </motion.g>
      ))}
    </g>
  );
}

const sparkRand = mulberry32(88);
const SPARK_COLORS = ["#fff6c8", "#e3f3d8", "#ffe9b8"];
const BURST_SPARKS = Array.from({ length: 16 }, (_, i) => ({
  x: (sparkRand() - 0.5) * 240,
  y: 20 - sparkRand() * 170,
  s: 1.1 + sparkRand() * 1.1,
  delay: i * 0.07 + sparkRand() * 0.15,
  c: SPARK_COLORS[i % SPARK_COLORS.length],
}));
const BURST_PAGES = [
  { dx: -70, rise: 110, rot: -40, delay: 0.05 },
  { dx: 14, rise: 150, rot: 30, delay: 0.18 },
  { dx: 76, rise: 100, rot: -24, delay: 0.3 },
  { dx: -24, rise: 180, rot: 50, delay: 0.42 },
];

/** Reading: a few loose pages flutter up from the stack while sparkles wink around it. */
function PagesBurst() {
  const [x0, y0] = BURST_AT.reading;
  return (
    <g>
      {BURST_PAGES.map((p, i) => (
        <motion.g
          key={`page-${i}`}
          initial={{ x: x0, y: y0, opacity: 0, rotate: 0, scale: 0.8 }}
          animate={{
            x: [x0, x0 + p.dx * 0.5, x0 + p.dx],
            y: [y0, y0 - p.rise * 0.6, y0 - p.rise],
            rotate: [0, p.rot, p.rot * 0.4],
            opacity: [0, 1, 1, 0],
            scale: [0.8, 1.6, 1.5],
          }}
          transition={{ duration: 2.3, delay: p.delay, ease: "easeOut" }}
        >
          <rect x="-6" y="-8" width="12" height="16" rx="1.6" fill="#fff8ec" />
          <g stroke="#d8cbb6" strokeWidth="0.8">
            <line x1="-3.5" x2="3.5" y1="-3.5" y2="-3.5" />
            <line x1="-3.5" x2="3.5" y1="0" y2="0" />
            <line x1="-3.5" x2="1.5" y1="3.5" y2="3.5" />
          </g>
        </motion.g>
      ))}
      <SparklesBurst at={BURST_AT.reading} />
    </g>
  );
}

/** Sparkles wink around a spot. */
function SparklesBurst({ at }: { at: Point }) {
  const [x0, y0] = at;
  return (
    <g>
      {BURST_SPARKS.map((sp, i) => (
        <motion.path
          key={i}
          d={SPARKLE}
          fill={sp.c}
          initial={{ x: x0 + sp.x, y: y0 + sp.y, scale: 0, opacity: 0, rotate: 0 }}
          animate={{ scale: [0, sp.s * 1.15, 0], opacity: [0, 1, 0], rotate: [0, 60] }}
          transition={{ duration: 1.3, delay: sp.delay, ease: "easeInOut" }}
        />
      ))}
    </g>
  );
}

const skyRand = mulberry32(303);
const BURST_STARS = Array.from({ length: 14 }, (_, i) => ({
  x: (skyRand() - 0.5) * 760,
  y: (skyRand() - 0.5) * 200,
  s: 0.9 + skyRand() * 1.2,
  delay: i * 0.09 + skyRand() * 0.2,
}));

/** Stars: a handful wink on across the sky, and one shoots across it. */
function StarsBurst() {
  const [x0, y0] = SKY_AT;
  return (
    <g>
      {BURST_STARS.map((st, i) => (
        <motion.path
          key={i}
          d={SPARKLE}
          fill="#fff8de"
          initial={{ x: x0 + st.x, y: y0 + st.y, scale: 0, opacity: 0 }}
          animate={{ scale: [0, st.s * 1.3, st.s, 0], opacity: [0, 1, 0.8, 0], rotate: [0, 45] }}
          transition={{ duration: 2.4, delay: st.delay, ease: "easeInOut" }}
        />
      ))}
      <motion.g
        initial={{ x: x0 - 320, y: y0 - 90, opacity: 0 }}
        animate={{ x: x0 + 260, y: y0 + 60, opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.4, delay: 0.5, ease: "easeIn" }}
      >
        <line x1="0" y1="0" x2="-70" y2="-18" stroke="#fff8de" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        <circle r="3" fill="#fffdf3" />
      </motion.g>
    </g>
  );
}

const shower = mulberry32(404);
const BURST_RAIN = Array.from({ length: 34 }, () => ({
  x: 380 + shower() * 640,
  delay: shower() * 1.2,
  fall: 330 + shower() * 140,
}));

/** Rain: a small cloud drifts in and lets a soft shower fall on the meadow. */
function RainBurst() {
  const [x0, y0] = SKY_AT;
  return (
    <g>
      <motion.g
        initial={{ x: x0 - 120, y: y0 + 10, opacity: 0 }}
        animate={{ x: [x0 - 120, x0, x0 + 40], opacity: [0, 0.95, 0.95, 0] }}
        transition={{ duration: 3, times: [0, 0.25, 0.8, 1], ease: "easeOut" }}
        fill="#eeeaf8"
      >
        <ellipse cx="0" cy="0" rx="120" ry="34" />
        <ellipse cx="-50" cy="-24" rx="60" ry="40" />
        <ellipse cx="40" cy="-30" rx="70" ry="46" />
      </motion.g>
      <g stroke="#8e9bd4" strokeWidth="2" strokeLinecap="round">
        {BURST_RAIN.map((r, i) => (
          <motion.line
            key={i}
            x1={r.x}
            x2={r.x - 4}
            y1="0"
            y2="18"
            initial={{ y: y0 + 30, opacity: 0 }}
            animate={{ y: y0 + 30 + r.fall, opacity: [0, 0.85, 0.85, 0] }}
            transition={{ duration: 0.9, delay: 0.5 + r.delay, ease: "easeIn" }}
          />
        ))}
      </g>
    </g>
  );
}

const RAYS = [-34, -20, -7, 6, 19, 32];

/** Sunlight: warm rays fan out from the sun (or the top of the sky at night) and fade. */
function SunlightBurst({ id, from }: { id: string; from: Point }) {
  const [x0, y0] = from;
  return (
    <g>
      {RAYS.map((a, i) => (
        <motion.path
          key={a}
          d="M0 0 L-34 640 L34 640 Z"
          fill={`url(#${id}-ray)`}
          transform={`translate(${x0} ${y0})`}
          initial={{ rotate: a - 8, opacity: 0, scaleY: 0.6 }}
          animate={{ rotate: a + 4, opacity: [0, 0.6, 0], scaleY: 1 }}
          transition={{ duration: 2.6, delay: i * 0.08, ease: "easeOut" }}
          style={{ transformOrigin: "0px 0px" }}
        />
      ))}
    </g>
  );
}

const BLOOM_SPOTS: [number, number, number][] = [
  [-230, 6, 1.3],
  [-170, -14, 1.1],
  [-110, 12, 1.5],
  [-52, -8, 1.2],
  [4, 16, 1.6],
  [60, -10, 1.25],
  [118, 10, 1.45],
  [176, -6, 1.15],
  [232, 12, 1.35],
  [-80, 34, 1.4],
  [90, 36, 1.5],
];

/** Life: small flowers open across the front of the meadow, then settle back into it. */
function BloomBurst() {
  const [x0, y0] = BURST_AT.life;
  return (
    <g>
      {BLOOM_SPOTS.map(([dx, dy, s], i) => (
        <g key={i} transform={`translate(${x0 + dx} ${y0 + dy}) scale(${s})`}>
          <motion.g
            initial={{ scale: 0, opacity: 0, rotate: -40 }}
            animate={{ scale: [0, 1.18, 1, 1, 0.9], opacity: [0, 1, 1, 1, 0], rotate: [-40, 0, 0, 0, 0] }}
            transition={{ duration: 2.8, delay: i * 0.07, times: [0, 0.2, 0.35, 0.8, 1], ease: "easeOut" }}
          >
            <path d="M0 2 L0 13" stroke="#6f9a6a" strokeWidth="1.4" />
            <ellipse cx="3.4" cy="9" rx="3.4" ry="1.5" fill="#7fa878" transform="rotate(-30 3.4 9)" />
            <g fill={FLOWER_COLORS[i % FLOWER_COLORS.length]}>
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 4} cy={Math.sin((a * Math.PI) / 180) * 4} r="3.6" />
              ))}
            </g>
            <circle r="2.2" fill="#f6cf74" />
          </motion.g>
        </g>
      ))}
    </g>
  );
}

/** A warm glow that comes and goes. With reduced motion it is the whole burst. */
function CalmBurst({ at, id }: { at: Point; id: string }) {
  const [x, y] = at;
  return (
    <motion.circle
      cx={x}
      cy={y}
      r="140"
      fill={`url(#${id}-warm)`}
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 0.9, 0] }}
      transition={{ duration: 1.8, ease: "easeInOut" }}
    />
  );
}

type BurstSpec = { area: Area; effect: SceneEffect; key: number };

/** Flowers and rain happen in front of everything; the rest sit with the props. */
const FRONT: SceneEffect[] = ["flowers", "rain"];
const isFront = (b: BurstSpec | null) => !!b && FRONT.includes(b.effect);

function Burst({ area, effect, id, calm, sun }: Omit<BurstSpec, "key"> & { id: string; calm: boolean; sun: Point | null }) {
  const sky = effect === "stars" || effect === "rain";
  const at = effect === "sunlight" ? (sun ?? SKY_AT) : effect === "flowers" ? BURST_AT.life : sky ? SKY_AT : BURST_AT[area];
  if (calm) return <CalmBurst at={at} id={id} />;
  let body: ReactNode;
  switch (effect) {
    case "notes":
      body = <NotesBurst at={at} />;
      break;
    case "fireflies":
      body = <FirefliesBurst id={id} at={at} />;
      break;
    case "sparkles":
      body = area === "reading" ? <PagesBurst /> : <SparklesBurst at={at} />;
      break;
    case "flowers":
      body = <BloomBurst />;
      break;
    case "stars":
      body = <StarsBurst />;
      break;
    case "rain":
      body = <RainBurst />;
      break;
    case "sunlight":
      body = <SunlightBurst id={id} from={at} />;
      break;
  }
  return (
    <motion.g exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      {effect !== "rain" && <CalmBurst at={at} id={id} />}
      {body}
    </motion.g>
  );
}

/* ------------------------------------------------------------------ */
/* Landscape                                                           */
/* ------------------------------------------------------------------ */

type Props = {
  scene: SceneState;
  focus?: Focus;
  className?: string;
  px?: MotionValue<number>;
  py?: MotionValue<number>;
};

/* ------------------------------------------------------------------ */
/* Room touches                                                        */
/* ------------------------------------------------------------------ */

const paneRand = mulberry32(808);
const CONDENSATION = Array.from({ length: 46 }, () => ({ x: paneRand() * 1200, y: paneRand() * 640 - 20, r: 1 + paneRand() * 2.2 }));

/** Night Greenhouse: you look out through fogged glass panes. */
function GreenhouseFrame() {
  return (
    <g pointerEvents="none">
      <g stroke="#0a120d" strokeOpacity="0.55" strokeWidth="7" fill="none">
        <path d="M-40 150 Q 600 -90 1240 150" />
        {[150, 450, 750, 1050].map((x) => (
          <line key={x} x1={x} y1={x === 150 || x === 1050 ? 88 : 30} x2={x} y2="740" />
        ))}
        <line x1="-40" y1="300" x2="1240" y2="300" />
      </g>
      <g fill="#edf3e8" opacity="0.16">
        {CONDENSATION.map((c, i) => (
          <circle key={i} cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r={c.r.toFixed(2)} />
        ))}
      </g>
    </g>
  );
}

// In the open sky between the tree and the moon.
const CONSTELLATION: Point[] = [
  [548, 70],
  [612, 122],
  [680, 84],
  [744, 136],
  [812, 94],
];

/** Observatory: one star for each area you've touched today, joined up as they light. */
function Constellation({ lit, id }: { lit: number; id: string }) {
  return (
    <g>
      {CONSTELLATION.slice(1).map(([x, y], i) => {
        const [px, py] = CONSTELLATION[i];
        const on = i + 1 < lit;
        return (
          <line
            key={i}
            x1={px}
            y1={py}
            x2={x}
            y2={y}
            stroke={on ? "#9d8cff" : "#a9acd0"}
            strokeOpacity={on ? 0.75 : 0.25}
            strokeWidth="1.6"
            strokeDasharray={on ? undefined : "3 6"}
            style={{ transition: "stroke-opacity 0.8s" }}
          />
        );
      })}
      {CONSTELLATION.map(([x, y], i) =>
        i < lit ? (
          <g key={i}>
            <circle cx={x} cy={y} r="16" fill={`url(#${id}-moonGlow)`} />
            <circle cx={x} cy={y} r="3.8" fill="#f5efd7" />
          </g>
        ) : (
          <circle key={i} cx={x} cy={y} r="3.2" fill="none" stroke="#a9acd0" strokeOpacity="0.6" strokeWidth="1.4" />
        ),
      )}
    </g>
  );
}

/** Riso Zine: the whole picture printed through a halftone screen. */
function Halftone({ id }: { id: string }) {
  return (
    <g pointerEvents="none">
      <defs>
        <pattern id={`${id}-halftone`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
          <circle cx="3.5" cy="3.5" r="1.6" fill="#2c4fd6" />
        </pattern>
      </defs>
      <rect x="-40" y="-1400" width="1280" height="2140" fill={`url(#${id}-halftone)`} opacity="0.16" style={{ mixBlendMode: "multiply" }} />
    </g>
  );
}

/** Tidepool: slow rings spreading on the water. */
function Ripples() {
  return (
    <g fill="none" stroke="#ffffff" strokeWidth="1.4">
      {[
        [760, 488, 46],
        [980, 494, 60],
        [1140, 482, 36],
      ].map(([x, y, rx], i) => (
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={rx * 0.22} className="rt-shimmer" style={{ animationDelay: `${-i * 1.1}s`, opacity: 0.5 }} />
      ))}
    </g>
  );
}

export function describeScene(s: SceneState) {
  const when = s.rainy
    ? "on a soft rainy day"
    : { morning: "in the morning", afternoon: "in the afternoon", golden: "at golden hour", night: "under a plum night sky" }[s.time];
  const bits: string[] = [];
  if (s.guitar > 0) bits.push("string lights glow above a guitar leaning on the tree");
  if (s.code > 0) bits.push("a laptop is lit on the little desk");
  if (s.reading > 0) bits.push("a stack of books glows on the grass");
  if (s.life > 0.4) bits.push("flowers are blooming");
  if (s.health > 0.4) bits.push("the sun is warm on the grass");
  if (s.creative > 0) bits.push("a few bright stars hang in the sky");
  if (s.celebrate) bits.push("a harmony sparkle drifts across the sky");
  return `A meadow ${when}${bits.length ? `: ${bits.join(", ")}.` : "."}`;
}

export function Landscape({ scene, focus = FOCUS.hero, className, px, py }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const rawId = useId();
  const id = `rt${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const fx = useMotionValue(0);
  const fy = useMotionValue(0);
  const mx = px ?? fx;
  const my = py ?? fy;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const calm = useReducedMotion() ?? false;
  const [burst, setBurst] = useState<BurstSpec | null>(null);
  const pulseAt = scene.pulse?.at;
  const pulseArea = scene.pulse?.area;
  const pulseEffect = scene.pulse?.effect;
  useEffect(() => {
    if (!pulseAt || !pulseArea || !pulseEffect) return;
    if (Date.now() - pulseAt > 2500) return;
    const show = setTimeout(() => setBurst({ area: pulseArea, effect: pulseEffect, key: pulseAt }), 0);
    const hide = setTimeout(() => setBurst(null), 3400);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [pulseAt, pulseArea, pulseEffect]);

  const theme: ThemeId = useActiveTheme();
  const time = ALWAYS_NIGHT.has(theme) ? "night" : scene.time;
  const p = scenePalette(theme, time, scene.rainy);
  const night = time === "night";
  const evening = night || time === "golden";
  const stitch = theme === "felt";
  const lit = [scene.guitar, scene.code, scene.reading, scene.life, scene.health].filter((x) => x > 0).length;
  const tiredDim = scene.tired ? 0.7 : 1;
  const lightLevel = clamp((0.18 + scene.guitar * 0.72 + (evening ? 0.18 : 0) + (scene.celebrate ? 0.1 : 0)) * tiredDim);
  const lantern = clamp((evening ? 0.6 : 0.18) + scene.reading * 0.35);
  const screen = scene.focused ? 1 : clamp(scene.code * 1.1);
  const fireflies = scene.code > 0 ? Math.round(3 + scene.code * 9 + (night ? 3 : 0)) : night ? 2 : 0;
  const notes = scene.guitar > 0 ? 2 + Math.round(scene.guitar * 4) : 0;
  const flowers = 16 + Math.round(scene.life * 30 + scene.walk * 8 + (scene.mood && scene.mood >= 4 ? 4 : 0));
  const sunBoost = Math.max(scene.walk, scene.health);
  const viewBox = computeViewBox(box.w, box.h, focus);

  return (
    <div ref={ref} className={cn("absolute inset-0 overflow-hidden", className)}>
      <svg viewBox={viewBox} preserveAspectRatio="xMidYMid slice" className="block h-full w-full" role="img" aria-label={describeScene(scene)}>
        <defs>
          <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-40" y2="740">
            {p.sky.map((c, i) => (
              <stop key={i} offset={[0, 0.3, 0.47, 0.6][i]} style={{ stopColor: c, transition: "stop-color 1.2s ease" }} />
            ))}
          </linearGradient>
          <linearGradient id={`${id}-haze`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={p.haze} stopOpacity="0" />
            <stop offset="0.7" stopColor={p.haze} stopOpacity="0.55" />
            <stop offset="1" stopColor={p.haze} stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id={`${id}-water`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={p.water[0]} />
            <stop offset="1" stopColor={p.water[1]} />
          </linearGradient>
          <radialGradient id={`${id}-sun`}>
            <stop offset="0" stopColor={p.sun?.glow ?? "#fff"} stopOpacity="0.85" />
            <stop offset="0.35" stopColor={p.sun?.glow ?? "#fff"} stopOpacity="0.35" />
            <stop offset="1" stopColor={p.sun?.glow ?? "#fff"} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-moonGlow`}>
            <stop offset="0" stopColor="#fff4d6" stopOpacity="0.6" />
            <stop offset="1" stopColor="#fff4d6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-bulb`}>
            <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.95" />
            <stop offset="0.4" stopColor="#ffc982" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffc982" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-lantern`}>
            <stop offset="0" stopColor="#ffd796" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffd796" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-screenGlow`}>
            <stop offset="0" stopColor="#efe3ff" stopOpacity="0.85" />
            <stop offset="0.5" stopColor="#cdb8ff" stopOpacity="0.3" />
            <stop offset="1" stopColor="#cdb8ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-bookGlow`}>
            <stop offset="0" stopColor="#f3f7d8" stopOpacity="0.8" />
            <stop offset="1" stopColor="#d8efcf" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-warm`}>
            <stop offset="0" stopColor="#ffcf96" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffcf96" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-ray`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ffdc96" stopOpacity="0.95" />
            <stop offset="0.7" stopColor="#ffe9bd" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fff1c9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${id}-screen`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#fff3e4" />
            <stop offset="1" stopColor="#e6dcff" />
          </linearGradient>
          <linearGradient id={`${id}-wood`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#e7b47a" />
            <stop offset="1" stopColor="#c2803f" />
          </linearGradient>
          <radialGradient id={`${id}-vignette`} gradientUnits="userSpaceOnUse" cx="626" cy="520" r="760">
            <stop offset="0.35" stopColor="#2b2135" stopOpacity="0" />
            <stop offset="1" stopColor="#2b2135" stopOpacity="0.42" />
          </radialGradient>
          <linearGradient id={`${id}-fog`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-40" y2="740">
            <stop offset="0" stopColor="#f3edf5" stopOpacity="0.05" />
            <stop offset="0.6" stopColor="#f3edf5" stopOpacity="0.5" />
            <stop offset="1" stopColor="#f3edf5" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id={`${id}-shoot`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={`${id}-moonMask`}>
            <rect x="-40" y="-40" width="80" height="80" fill="black" />
            <circle cx="0" cy="0" r="28" fill="white" />
            <circle cx="12" cy="-9" r="25" fill="black" />
          </mask>
          <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id={`${id}-dim`} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0.6 0.04 0.08 0 0.03  0.03 0.54 0.08 0 0.01  0.08 0.06 0.74 0 0.07  0 0 0 1 0"
            />
          </filter>
        </defs>

        {/* sky */}
        <rect x="-40" y="-1400" width="1280" height="2140" fill={`url(#${id}-sky)`} />

        <Depth depth={3} px={mx} py={my}>
          {p.stars > 0 && (
            <g fill="#fff8ec">
              {STARS.map((s, i) => {
                const o = p.stars * (night ? 1 : clamp(1 - s.y / 240));
                if (o < 0.05) return null;
                return (
                  <circle
                    key={i}
                    cx={s.x}
                    cy={s.y}
                    r={s.r}
                    className="rt-twinkle"
                    style={{ ["--o" as string]: o, opacity: o, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s` }}
                  />
                );
              })}
            </g>
          )}
          {scene.singing && (
            <g fill="#fff1dc">
              {[
                [980, 250, 1],
                [1060, 178, 0.8],
                [826, 92, 0.7],
                [1124, 300, 0.9],
                [760, 300, 0.6],
                [1010, 60, 0.75],
              ].map(([x, y, s], i) => (
                <path
                  key={i}
                  d={SPARKLE}
                  transform={`translate(${x} ${y}) scale(${s})`}
                  className="rt-twinkle"
                  style={{ ["--o" as string]: 0.95, animationDuration: `${3 + i * 0.6}s` }}
                />
              ))}
            </g>
          )}
          {p.sun && (
            <g>
              <circle cx={p.sun.x} cy={p.sun.y} r={170 + sunBoost * 120} fill={`url(#${id}-sun)`} style={{ opacity: 0.75 + sunBoost * 0.25 }} />
              <circle cx={p.sun.x} cy={p.sun.y} r={p.sun.r} fill={p.sun.color} />
            </g>
          )}
          {night && !scene.rainy && (
            <g fill="#fff6e4">
              {NIGHT_SPARKLES.map(([x, y, sc, dur], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}>
                  <path d={SPARKLE} className="rt-star" style={{ animationDuration: `${dur}s`, animationDelay: `${-i * 1.3}s` }} />
                </g>
              ))}
            </g>
          )}
          {/* Creative days leave a few bright stars in the sky, even by day. */}
          {!night && scene.creative > 0 && (
            <g fill="#fffaf0" opacity={0.55 + scene.creative * 0.35}>
              {NIGHT_SPARKLES.slice(0, Math.max(1, Math.round(scene.creative * NIGHT_SPARKLES.length))).map(([x, y, sc, dur], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${sc})`}>
                  <path d={SPARKLE} className="rt-star" style={{ animationDuration: `${dur}s`, animationDelay: `${-i * 1.3}s` }} />
                </g>
              ))}
            </g>
          )}
          {p.moon > 0 && (
            // The moon glides to its spot for the time of day; its halo breathes slowly after dark.
            <motion.g
              opacity={p.moon}
              initial={false}
              animate={{ x: p.moonAt.x, y: p.moonAt.y }}
              transition={{ duration: 2.4, ease: "easeInOut" }}
            >
              <circle r={night ? 110 + sunBoost * 40 : 80} fill={`url(#${id}-moonGlow)`} className={evening ? "rt-moon-glow" : undefined} />
              <circle r="28" fill="#fff3d1" mask={`url(#${id}-moonMask)`} />
            </motion.g>
          )}
          {theme === "observatory" && <Constellation lit={lit} id={id} />}
          {scene.celebrate && evening && (
            <g className="rt-shoot" style={{ animationDelay: "-6s" }}>
              <line x1="1080" y1="70" x2="1160" y2="36" stroke={`url(#${id}-shoot)`} strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
        </Depth>

        {/* clouds */}
        <g fill={p.cloud} style={{ opacity: p.cloudOpacity, transition: "opacity 1.2s" }}>
          {CLOUDS.map((c, i) => (
            <g key={i} transform={`translate(0 ${c.y})`}>
              <g
                className="rt-drift"
                style={{ animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s`, ["--rest" as string]: `${c.rest}px` }}
              >
                <g transform={`scale(${c.s})`}>
                  <ellipse cx="0" cy="0" rx="64" ry="15" />
                  <ellipse cx="-26" cy="-9" rx="32" ry="16" />
                  <ellipse cx="16" cy="-15" rx="36" ry="21" />
                  <ellipse cx="46" cy="-4" rx="24" ry="12" />
                </g>
              </g>
            </g>
          ))}
        </g>

        <Depth depth={5} px={mx} py={my}>
          <Hills p={p} id={id} stitch={stitch} />
        </Depth>
        <Depth depth={8} px={mx} py={my}>
          <MidHills p={p} id={id} stitch={stitch} />
          {theme === "tidepool" && <Ripples />}
        </Depth>
        <Depth depth={12} px={mx} py={my}>
          <NearGround p={p} stitch={stitch} />
        </Depth>

        <Depth depth={15} px={mx} py={my}>
          <Tree p={p} id={id} />
          {/* glows sit behind the objects and outside the night filter */}
          <circle cx="452" cy="520" r="120" fill={`url(#${id}-warm)`} style={{ opacity: scene.guitar * 0.75, transition: "opacity 1s" }} />
          <DeskGlow screen={screen} lantern={lantern} focused={scene.focused} id={id} />
          <circle cx="935" cy="590" r="130" fill={`url(#${id}-bookGlow)`} style={{ opacity: clamp(scene.reading * 0.85), transition: "opacity 1s" }} />
          <circle cx="1030" cy="606" r="46" fill={`url(#${id}-lantern)`} style={{ opacity: scene.water * 0.55, transition: "opacity 1s" }} />
          <g filter={p.dim ? `url(#${id}-dim)` : undefined}>
            <Blanket />
            <DeskBody />
            <Guitar id={id} />
            <Books count={scene.stack} title={scene.book?.title} progress={scene.book?.progress ?? 0} />
            <TeaBody />
          </g>
          {/* lit details stay bright at night */}
          <DeskLit screen={screen} lantern={lantern} id={id} />
          <Steam water={scene.water} />
          <StringLights level={lightLevel} id={id} />
          {notes > 0 && (
            <g fill="#fff3e2" stroke="#c98a5a" strokeOpacity="0.35" strokeWidth="0.6">
              {Array.from({ length: notes }, (_, i) => (
                <g key={i} transform={`translate(${440 + (i % 3) * 14} ${505 - (i % 2) * 18})`}>
                  <path
                    d={NOTE}
                    className="rt-rise"
                    style={{
                      ["--dx" as string]: `${(i % 2 ? 1 : -1) * (14 + i * 6)}px`,
                      animationDelay: `${-i * (6 / notes)}s`,
                    }}
                  />
                </g>
              ))}
            </g>
          )}
          <AnimatePresence>
            {burst && !isFront(burst) && <Burst key={burst.key} area={burst.area} effect={burst.effect} id={id} calm={calm} sun={p.sun ? [p.sun.x, p.sun.y] : null} />}
          </AnimatePresence>
        </Depth>

        <Depth depth={20} px={mx} py={my}>
          {!scene.rainy && (
            <g fill={night ? "#e6dcff" : "#fffaf0"} opacity={night ? 0.6 : 0.8}>
              {MOTES.map((m, i) => (
                <circle
                  key={i}
                  cx={m.x.toFixed(1)}
                  cy={m.y.toFixed(1)}
                  r={m.r.toFixed(2)}
                  className="rt-float"
                  style={{
                    ["--fx" as string]: `${m.fx.toFixed(1)}px`,
                    ["--fy" as string]: `${m.fy.toFixed(1)}px`,
                    animationDuration: `${m.dur.toFixed(1)}s`,
                    animationDelay: `${m.delay.toFixed(1)}s`,
                  }}
                />
              ))}
            </g>
          )}
          <g filter={p.dim ? `url(#${id}-dim)` : undefined}>
            <Flowers count={Math.min(FLOWERS.length, flowers)} />
          </g>
          <AnimatePresence>
            {burst && isFront(burst) && <Burst key={burst.key} area={burst.area} effect={burst.effect} id={id} calm={calm} sun={null} />}
          </AnimatePresence>
          {fireflies > 0 && (
            <g>
              {FIREFLIES.slice(0, fireflies).map((f, i) => (
                <g key={i} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})`}>
                  <g
                    className="rt-firefly"
                    style={{
                      ["--fx" as string]: `${f.fx.toFixed(1)}px`,
                      ["--fy" as string]: `${f.fy.toFixed(1)}px`,
                      animationDelay: `${f.delay}s, ${f.delay}s`,
                      animationDuration: `9s, ${f.blink}s`,
                    }}
                  >
                    <circle r="8" fill={`url(#${id}-bulb)`} />
                    <circle r="1.9" fill="#fff6c4" />
                  </g>
                </g>
              ))}
            </g>
          )}
          {scene.celebrate && (
            <g fill="#ffe9b8">
              {[
                [384, 118],
                [560, 52],
                [700, 140],
                [818, 196],
                [470, 236],
              ].map(([x, y], i) => (
                <path
                  key={i}
                  d={SPARKLE}
                  transform={`translate(${x} ${y}) scale(${0.8 + (i % 2) * 0.4})`}
                  className="rt-twinkle"
                  style={{ ["--o" as string]: 1, animationDuration: `${2.4 + i * 0.5}s` }}
                />
              ))}
            </g>
          )}
        </Depth>

        {theme === "greenhouse" && <GreenhouseFrame />}
        {theme === "riso" && <Halftone id={id} />}

        {/* mood & weather overlays */}
        {scene.mood != null && scene.mood >= 4 && (
          <rect x="-40" y="-1400" width="1280" height="2140" fill="#ffc9a0" opacity="0.07" style={{ mixBlendMode: "soft-light" }} />
        )}
        {scene.tired && <rect x="-40" y="-1400" width="1280" height="2140" fill={`url(#${id}-fog)`} />}
        {scene.rainy && (
          <g stroke="#f2eefa" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round">
            {RAIN.map((r, i) => (
              <line
                key={i}
                x1={r.x}
                y1={r.y}
                x2={r.x - 4}
                y2={r.y + 16}
                className="rt-rain"
                style={{ animationDelay: `${r.delay}s`, animationDuration: `${r.dur}s` }}
              />
            ))}
          </g>
        )}
        {scene.focused && <rect x="-40" y="-1400" width="1280" height="2140" fill={`url(#${id}-vignette)`} />}

      </svg>
    </div>
  );
}
