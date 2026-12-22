"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const FOCUS =
  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)]";

/** A row of native radio buttons dressed as chips: arrow keys move between them for free. */
export function Choices<T extends string>({
  name,
  legend,
  hint,
  value,
  options,
  onChange,
  render,
  className,
  hideLegend,
}: {
  name: string;
  legend: string;
  hint?: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  render: (o: T, checked: boolean) => ReactNode;
  className?: string;
  hideLegend?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={cn("mb-2 text-sm font-semibold", hideLegend && "sr-only")}>{legend}</legend>
      {hint && <p className="-mt-1 mb-2 text-xs text-ink-soft">{hint}</p>}
      <div className={cn("flex flex-wrap gap-2", className)}>
        {options.map((o) => (
          <label key={o} className="relative flex cursor-pointer">
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="peer sr-only" />
            <span className={cn("flex w-full rounded-full", FOCUS)}>{render(o, value === o)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A chip that looks pressed when chosen. */
export function ChipFace({ checked, children, className, style }: { checked: boolean; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <span
      className={cn(
        "inline-flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[0.82rem] font-semibold transition-colors",
        checked ? "bg-ink text-bg" : "bg-well text-ink-soft hover:bg-well-strong hover:text-ink",
        className,
      )}
      style={style}
    >
      {children}
    </span>
  );
}

/** A native checkbox dressed as a switch. */
export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-ink-soft">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className={cn(
          "relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors duration-300",
          checked ? "bg-ink" : "bg-well-strong",
          FOCUS,
        )}
      >
        <span
          className={cn(
            "absolute left-1 top-1 h-5 w-5 rounded-full bg-bg shadow-sm transition-transform duration-300 ease-[var(--ease-gentle)]",
            checked && "translate-x-5",
          )}
        />
      </span>
    </label>
  );
}
