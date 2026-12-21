import { useId } from "react";

function smoothPath(points: [number, number][]) {
  if (points.length < 2) return "";
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** A soft wave of the last days. The faint line is the week before. */
export function Sparkline({
  values,
  previous,
  color,
  height = 64,
  label,
}: {
  values: number[];
  previous?: number[];
  color: string;
  height?: number;
  label: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const W = 300;
  const H = height;
  const toPts = (vals: number[]) =>
    vals.map((v, i) => [(i / (vals.length - 1)) * W, H - 6 - Math.max(0, Math.min(1, v)) * (H - 16)] as [number, number]);
  const pts = toPts(values);
  const line = smoothPath(pts);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-full w-full" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`sp${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.32" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {previous && (
        <path d={smoothPath(toPts(previous))} fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      )}
      <path d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={`url(#sp${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
