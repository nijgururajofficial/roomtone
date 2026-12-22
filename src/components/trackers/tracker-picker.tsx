"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LIBRARY, ONBOARDING_MAX, ONBOARDING_MIN } from "@/lib/trackers/library";
import { AREAS } from "@/lib/trackers/meta";
import { cn } from "@/lib/utils";
import { TrackerBadge } from "./tracker-badge";

/** Choose three to six trackers from the library. Custom ones can come later. */
export function TrackerPicker({
  initial = [],
  submit,
  secondary,
  onDone,
}: {
  initial?: string[];
  submit: string;
  secondary?: React.ReactNode;
  onDone: (templateIds: string[]) => void;
}) {
  const [picked, setPicked] = useState<string[]>(initial.slice(0, ONBOARDING_MAX));
  const full = picked.length >= ONBOARDING_MAX;
  const enough = picked.length >= ONBOARDING_MIN;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : full ? p : [...p, id]));

  return (
    <div>
      <fieldset>
        <legend className="sr-only">Trackers</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LIBRARY.map((t) => {
            const on = picked.includes(t.id);
            return (
              <label key={t.id} className={cn("relative flex", !on && full ? "cursor-default opacity-50" : "cursor-pointer")}>
                <input type="checkbox" checked={on} disabled={!on && full} onChange={() => toggle(t.id)} className="peer sr-only" />
                <span
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[18px] p-2.5 pr-3 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)]",
                    on ? "bg-card-strong shadow-soft" : "bg-well hover:bg-well-strong",
                  )}
                >
                  <TrackerBadge icon={t.icon} tint={t.tint} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-sm font-semibold leading-tight">{t.name}</span>
                    <span className="block truncate text-xs text-ink-soft">{AREAS[t.area].label}</span>
                  </span>
                  <span
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors",
                      on ? "border-transparent bg-ink text-bg" : "border-line",
                    )}
                    aria-hidden
                  >
                    {on && <Check size={12} strokeWidth={3} />}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft" aria-live="polite">
          {picked.length} chosen
          {!enough ? ` · pick ${ONBOARDING_MIN - picked.length} more` : full ? " · that's plenty for now" : ""}
        </p>
        <div className="flex items-center gap-2">
          {secondary}
          <Button variant="solid" disabled={!enough} onClick={() => onDone(picked)}>
            {submit}
          </Button>
        </div>
      </div>
      <p className="mt-3 text-xs text-ink-faint">You can add, remove or build your own trackers any time.</p>
    </div>
  );
}
