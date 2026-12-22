"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, type ReactNode } from "react";
import { useActiveTheme } from "@/lib/themes";
import type { ThemeId } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * How far along something is, drawn in the current theme's own way: a ring in
 * Cream and Plum, a level meter on the Tape Deck, a vine in the Greenhouse,
 * halftone ink in the Zine, an orbit in the Observatory, thread in Felt and a
 * filling pool by the sea. The number in the middle stays the same everywhere.
 */
export function ProgressRing({
  value,
  color,
  size = 88,
  stroke = 7,
  label,
  children,
  theme: only,
}: {
  value: number;
  color: string;
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
  /** Draw it as this theme would, instead of the one on screen (for previews). */
  theme?: ThemeId;
}) {
  const active = useActiveTheme();
  const theme = only ?? active;
  const v = Math.max(0, Math.min(1, value));
  const reduce = useReducedMotion() ?? false;
  const rawId = useId();
  const id = `pr${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const Face = FACES[theme];
  const open = theme === "tidepool";
  const glow = theme === "observatory" && v >= 1;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <Face v={v} color={color} size={size} stroke={stroke} id={id} reduce={reduce} />
      <div
        className={cn(
          "absolute grid place-items-center rounded-full",
          !open && "bg-card-strong shadow-[inset_0_1px_0_var(--card-edge)]",
          theme === "riso" && "shadow-[inset_0_0_0_1.5px_var(--ink)]",
        )}
        style={{ inset: stroke + 3, boxShadow: glow ? "0 0 22px rgba(245, 239, 215, 0.35), inset 0 1px 0 var(--card-edge)" : undefined }}
      >
        <motion.span
          key={Math.round(v * 100)}
          className="grid place-items-center"
          initial={{ scale: 0.9, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* The Observatory's face is very wide; set its numbers a little smaller. */}
          {theme === "observatory" ? <span className="grid scale-[0.82] place-items-center">{children}</span> : children}
        </motion.span>
      </div>
    </div>
  );
}

type FaceProps = { v: number; color: string; size: number; stroke: number; id: string; reduce: boolean };

const EASE = [0.22, 1, 0.36, 1] as const;

/** A point on the ring, measured clockwise from the top. */
function at(c: number, r: number, turn: number): [number, number] {
  const a = turn * 2 * Math.PI - Math.PI / 2;
  return [c + r * Math.cos(a), c + r * Math.sin(a)];
}

/** An arc from the top, clockwise, as far as `turn` (0 to 1). */
function arc(c: number, r: number, turn: number) {
  if (turn <= 0) return "";
  if (turn >= 0.9999) return `M ${c} ${c - r} A ${r} ${r} 0 1 1 ${c} ${c + r} A ${r} ${r} 0 1 1 ${c} ${c - r}`;
  const [x, y] = at(c, r, turn);
  return `M ${c} ${c - r} A ${r} ${r} 0 ${turn > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
}

/** Cream and Plum: the soft ring. */
function Classic({ v, color, size, stroke, reduce }: FaceProps) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // The arc is drawn with stroke-dashoffset: the one non-transform property we
  // animate, because a ring that fills can't be drawn any other way.
  return (
    <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--well-strong)" strokeWidth={stroke} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - v) }}
        transition={reduce ? { duration: 0 } : { duration: 0.45, ease: EASE }}
      />
    </svg>
  );
}

/** Tape Deck: a ring of level lights that tips into signal orange at the goal. */
function Meter({ v, color, size, stroke }: FaceProps) {
  const n = Math.max(16, Math.min(36, Math.round(size / 3.2)));
  const mid = size / 2;
  const outer = mid - 1;
  const inner = mid - stroke - 1;
  const lit = Math.round(v * n);
  const width = Math.max(1.6, ((2 * Math.PI * (outer + inner)) / 2 / n) * 0.5);
  return (
    <svg width={size} height={size} className="absolute inset-0" aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const [x1, y1] = at(mid, inner, (i + 0.5) / n);
        const [x2, y2] = at(mid, outer, (i + 0.5) / n);
        const on = i < lit;
        const peak = v >= 1 && i >= n - 3;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth={width}
            strokeLinecap="round"
            style={{ stroke: peak ? "#d9502a" : on ? color : "var(--well-strong)", transition: `stroke 0.25s ease ${on ? i * 0.012 : 0}s` }}
          />
        );
      })}
    </svg>
  );
}

/** Night Greenhouse: a vine that grows round, with a bud that opens at the goal. */
function Vine({ v, color, size, stroke }: FaceProps) {
  const mid = size / 2;
  const r = mid - stroke / 2 - 1;
  const leafEvery = size < 60 ? 0.2 : 0.125;
  const leaves: number[] = [];
  for (let t = leafEvery * 0.6; t < v - 0.02; t += leafEvery) leaves.push(t);
  const leafL = Math.max(3.5, stroke * 0.95);
  const leafW = Math.max(1.8, stroke * 0.45);
  const [tx, ty] = at(mid, r, Math.max(v, 0.001));
  const petal = Math.max(2.2, stroke * 0.55);
  return (
    <svg width={size} height={size} className="absolute inset-0" aria-hidden>
      <circle cx={mid} cy={mid} r={r} fill="none" stroke="var(--well-strong)" strokeWidth={Math.max(1.5, stroke * 0.4)} />
      {v > 0 && <path d={arc(mid, r, v)} fill="none" stroke="#6d9a5f" strokeWidth={Math.max(2, stroke * 0.5)} strokeLinecap="round" />}
      {leaves.map((t, i) => {
        const [x, y] = at(mid, r, t);
        const deg = t * 360 + (i % 2 ? 40 : -40);
        const out = i % 2 ? 1 : -1;
        const [ox, oy] = at(0, out * leafW, t);
        return <ellipse key={i} cx={x + ox} cy={y + oy} rx={leafL / 2} ry={leafW / 2} fill={i % 2 ? "#8cc084" : "#6d9a5f"} transform={`rotate(${deg} ${x + ox} ${y + oy})`} />;
      })}
      {v > 0 && v < 1 && <ellipse cx={tx} cy={ty} rx={petal * 0.7} ry={petal} fill={color} transform={`rotate(${v * 360} ${tx} ${ty})`} />}
      {v >= 1 && (
        <g>
          {[0, 1, 2, 3, 4].map((k) => {
            const [px, py] = at(mid, petal * 1.05, k / 5);
            return <circle key={k} cx={px} cy={py - mid + (mid - r)} r={petal} fill={color} />;
          })}
          <circle cx={mid} cy={mid - r} r={petal * 0.65} fill="#f2b45a" />
        </g>
      )}
    </svg>
  );
}

/** Riso Zine: halftone dots laid down in a band, printed a touch off-register. */
function Halftone({ v, color, size, stroke, id }: FaceProps) {
  const mid = size / 2;
  const r = mid - stroke * 0.75 - 1;
  const cell = size < 60 ? 2.6 : 3.2;
  return (
    <svg width={size} height={size} className="absolute inset-0" aria-hidden>
      <defs>
        <pattern id={`${id}-dots`} width={cell} height={cell} patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
          {/* The tracker's tint, deepened toward the ink so the dots print clearly. */}
          <circle cx={cell / 2} cy={cell / 2} r={cell * 0.42} style={{ fill: `color-mix(in oklab, ${color} 62%, #1c1c28)` }} />
        </pattern>
      </defs>
      <circle cx={mid} cy={mid} r={r} fill="none" stroke="var(--well-strong)" strokeWidth={stroke * 1.5} />
      {v > 0 && <path d={arc(mid, r, v)} fill="none" stroke={`url(#${id}-dots)`} strokeWidth={stroke * 1.5} />}
      <circle cx={mid} cy={mid} r={mid - 1.5} fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <circle cx={mid + 1.4} cy={mid - 1.1} r={mid - 2} fill="none" stroke="#ff4fa3" strokeWidth="1.2" opacity="0.7" />
    </svg>
  );
}

/** Observatory: a planet travelling its orbit; it completes the circle at the goal. */
function Orbit({ v, color, size, stroke, reduce }: FaceProps) {
  const mid = size / 2;
  const r = mid - stroke / 2 - 1;
  const c = 2 * Math.PI * r;
  const planet = Math.max(3, stroke * 0.75);
  return (
    <svg width={size} height={size} className="absolute inset-0" aria-hidden>
      <circle cx={mid} cy={mid} r={r} fill="none" stroke="var(--line)" strokeWidth={1.5} />
      <motion.circle
        cx={mid}
        cy={mid}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(1.8, stroke * 0.4)}
        strokeLinecap="round"
        strokeDasharray={c}
        transform={`rotate(-90 ${mid} ${mid})`}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - v) }}
        transition={reduce ? { duration: 0 } : { duration: 0.6, ease: EASE }}
      />
      <motion.g initial={false} animate={{ rotate: v * 360 }} transition={reduce ? { duration: 0 } : { duration: 0.6, ease: EASE }}>
        {/* Spans the whole ring so the turn happens around its centre. */}
        <circle cx={mid} cy={mid} r={mid} fill="none" />
        <circle cx={mid} cy={mid - r} r={planet} fill={color} stroke="var(--card-strong)" strokeWidth={2} />
      </motion.g>
    </svg>
  );
}

/** Felt & Stitch: thread wound round, with running stitches on top. */
function Thread({ v, color, size, stroke }: FaceProps) {
  const mid = size / 2;
  const r = (size - stroke) / 2;
  const d = arc(mid, r, v);
  return (
    <svg width={size} height={size} className="absolute inset-0" aria-hidden>
      <circle cx={mid} cy={mid} r={r} fill="none" stroke="var(--well-strong)" strokeWidth={stroke} strokeDasharray="3 3" />
      {v > 0 && (
        <>
          <path d={d} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
          <path d={d} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={1.2} strokeDasharray="3 3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Tidepool: water rises inside the pool until it's full. */
function Pool({ v, color, size, stroke, id, reduce }: FaceProps) {
  const mid = size / 2;
  const inner = mid - stroke - 3;
  const top = mid - inner;
  const level = top + (1 - v) * inner * 2;
  const amp = Math.max(1.5, size / 36);
  const step = size / 4;
  const wave = (y: number) =>
    `M ${-size} ${y} q ${step / 2} ${-amp} ${step} 0 t ${step} 0 t ${step} 0 t ${step} 0 t ${step} 0 t ${step} 0 t ${step} 0 t ${step} 0 V ${size * 2} H ${-size} Z`;
  return (
    <svg width={size} height={size} className="absolute inset-0" aria-hidden>
      <defs>
        <clipPath id={`${id}-pool`}>
          <circle cx={mid} cy={mid} r={inner} />
        </clipPath>
      </defs>
      <circle cx={mid} cy={mid} r={inner} fill="var(--card-strong)" />
      <g clipPath={`url(#${id}-pool)`}>
        <motion.g initial={false} animate={{ y: v > 0 ? level : size }} transition={reduce ? { duration: 0 } : { duration: 0.6, ease: EASE }}>
          <path d={wave(0)} fill="#bfe6dc" className="rt-wave" />
          <path d={wave(amp * 1.6)} fill="#8fd1c4" className="rt-wave rt-wave-slow" />
        </motion.g>
      </g>
      <circle cx={mid} cy={mid} r={mid - stroke / 2 - 1} fill="none" stroke={color} strokeWidth={Math.max(2, stroke * 0.6)} />
    </svg>
  );
}

const FACES: Record<ThemeId, (p: FaceProps) => ReactNode> = {
  cream: Classic,
  plum: Classic,
  tape: Meter,
  greenhouse: Vine,
  riso: Halftone,
  observatory: Orbit,
  felt: Thread,
  tidepool: Pool,
};
