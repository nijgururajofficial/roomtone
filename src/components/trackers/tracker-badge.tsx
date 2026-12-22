import { Shapes } from "lucide-react";
import { TINTS, TRACKER_ICONS } from "@/lib/trackers/meta";
import type { Tint } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A tracker's icon on a soft ball of its tint. */
export function TrackerBadge({ icon, tint, size = 52, className }: { icon: string; tint: Tint; size?: number; className?: string }) {
  const Icon = TRACKER_ICONS[icon] ?? Shapes;
  const color = TINTS[tint].color;
  return (
    <span
      className={cn("relative grid shrink-0 place-items-center rounded-full", className)}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 32% 28%, color-mix(in oklab, ${color} 35%, white), ${color})`,
        boxShadow: `0 10px 22px -12px ${color}, inset 0 1px 0 rgba(255,255,255,0.6)`,
      }}
      aria-hidden
    >
      <Icon size={size * 0.46} strokeWidth={1.6} color="#4b2e4f" />
    </span>
  );
}
