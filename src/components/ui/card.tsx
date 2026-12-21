import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type CardProps = HTMLAttributes<HTMLDivElement> & { tint?: string; as?: "div" | "section" | "article" };

export function Card({ tint, className, style, as: As = "div", ...props }: CardProps) {
  return (
    <As
      className={cn("card relative", className)}
      style={
        tint
          ? {
              backgroundImage: `linear-gradient(165deg, color-mix(in oklab, ${tint} 92%, transparent) 0%, color-mix(in oklab, ${tint} 40%, transparent) 46%, transparent 85%)`,
              ...style,
            }
          : style
      }
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("display text-[1.9rem] leading-none text-ink", className)} {...props} />;
}

export function CardLead({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-2 text-sm text-ink-soft", className)} {...props} />;
}
