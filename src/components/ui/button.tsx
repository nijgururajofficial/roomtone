import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

type Variant = "solid" | "soft" | "ghost" | "glass" | "tint";
type Size = "sm" | "md" | "icon" | "icon-sm";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
  tint?: { bg: string; ink: string };
};

const variants: Record<Variant, string> = {
  solid:
    "bg-ink text-bg shadow-[0_8px_20px_-10px_rgba(75,46,79,0.7)] hover:bg-[color-mix(in_oklab,var(--ink)_88%,var(--lavender))]",
  soft: "bg-well-strong text-ink hover:bg-[color-mix(in_oklab,var(--well-strong)_100%,var(--lavender)_18%)]",
  ghost: "text-ink-soft hover:bg-well hover:text-ink",
  glass:
    "bg-[color-mix(in_srgb,var(--scene-light-scrim)_55%,transparent)] text-[var(--scene-light-ink)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_10px_24px_-14px_rgba(75,46,79,0.5)] hover:bg-[color-mix(in_srgb,var(--scene-light-scrim)_75%,transparent)]",
  tint: "hover:brightness-[0.98]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[0.82rem] gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  icon: "h-11 w-11",
  "icon-sm": "h-9 w-9",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "soft", size = "md", asChild, tint, style, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      ref={ref}
      className={cn(
        "inline-flex shrink-0 cursor-pointer select-none items-center justify-center rounded-full font-semibold transition-[background-color,transform,box-shadow,color] duration-300 ease-[var(--ease-gentle)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        className,
      )}
      style={tint ? { background: tint.bg, color: tint.ink, ...style } : style}
      {...props}
    />
  );
});
