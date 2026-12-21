import type { ReactNode } from "react";
import { CATEGORY_META } from "@/lib/categories";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CategoryPill({ category, children, className }: { category: Category; children?: ReactNode; className?: string }) {
  const m = CATEGORY_META[category];
  return (
    <span
      className={cn("inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold", className)}
      style={{ background: m.tint, color: m.ink }}
    >
      {children ?? m.label}
    </span>
  );
}

export function Chip({ children, className, style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <span
      className={cn("inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-card-strong px-3 text-[0.8rem] font-medium text-ink-soft", className)}
      style={style}
    >
      {children}
    </span>
  );
}
