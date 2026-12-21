import { BookOpen, CodeXml, Guitar, Leaf, type LucideIcon } from "lucide-react";
import { CATEGORY_META } from "@/lib/categories";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  guitar: Guitar,
  code: CodeXml,
  reading: BookOpen,
  life: Leaf,
};

export function CategoryBadge({ category, size = 56, className }: { category: Category; size?: number; className?: string }) {
  const Icon = CATEGORY_ICON[category];
  const m = CATEGORY_META[category];
  return (
    <span
      className={cn("relative grid shrink-0 place-items-center rounded-full", className)}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 32% 28%, color-mix(in oklab, ${m.color} 35%, white), ${m.color})`,
        boxShadow: `0 10px 22px -12px ${m.color}, inset 0 1px 0 rgba(255,255,255,0.6)`,
      }}
      aria-hidden
    >
      <Icon size={size * 0.46} strokeWidth={1.6} color="#4b2e4f" />
    </span>
  );
}
