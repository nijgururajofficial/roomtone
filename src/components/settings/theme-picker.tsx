"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { timeOfDay } from "@/lib/dates";
import { useNow, useSceneState } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { resolveTheme, THEME_GROUPS, THEMES } from "@/lib/themes";
import type { ThemePref } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ThemeThumbnail } from "./theme-thumbnail";

const HOUR = { morning: "morning", afternoon: "afternoon", golden: "golden hour", night: "night" } as const;

const themeName = (pref: ThemePref) => (pref === "sky" ? "Follow the sky" : THEMES[pref].label);
const themeHint = (pref: ThemePref) => (pref === "sky" ? "Cream by day, Plum after dark." : THEMES[pref].hint);

/** Follow the sky: Cream's afternoon, cut on the diagonal by Plum's night. */
function SkyThumbnail() {
  return (
    <span className="relative block">
      <ThemeThumbnail theme="cream" time="afternoon" />
      <span className="absolute inset-0 block" style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}>
        <ThemeThumbnail theme="plum" time="night" />
      </span>
    </span>
  );
}

/**
 * Theme choices as small previews of the real thing, grouped Light, Dark and
 * Expressive. A choice applies the moment it's picked.
 */
export function ThemePicker() {
  const pref = useRoomtone((s) => s.settings.theme);
  const update = useRoomtone((s) => s.updateSettings);
  const scene = useSceneState();
  const now = useNow(60_000);
  const [announce, setAnnounce] = useState("");
  const skyNow = resolveTheme("sky", now);

  const choose = (id: ThemePref) => {
    update({ theme: id });
    setAnnounce(`${themeName(id)} applied.`);
  };

  return (
    <div className="flex flex-col gap-6">
      {THEME_GROUPS.map((g) => (
        <div key={g.id}>
          <div className="mb-2.5 flex flex-wrap items-baseline gap-x-2">
            <h3 id={`theme-group-${g.id}`} className="font-semibold">
              {g.label}
            </h3>
            <p className="text-xs text-ink-soft">{g.lead}</p>
          </div>
          <div role="radiogroup" aria-labelledby={`theme-group-${g.id}`} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {g.themes.map((id) => {
              const on = pref === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => choose(id)}
                  className={cn(
                    "flex cursor-pointer flex-col overflow-hidden rounded-[22px] p-1.5 text-left transition-all",
                    on ? "bg-card-strong shadow-soft ring-2 ring-[var(--focus)]" : "bg-well hover:bg-well-strong",
                  )}
                >
                  <span className="block overflow-hidden rounded-[16px] shadow-[inset_0_0_0_1px_var(--line)]">
                    {id === "sky" ? <SkyThumbnail /> : <ThemeThumbnail theme={id} time={scene.time} rainy={scene.rainy} />}
                  </span>
                  <span className="block px-1.5 pb-1.5 pt-2.5">
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.95rem] font-semibold leading-tight">
                      {themeName(id)}
                      {id === "cream" && <span className="rounded-full bg-well-strong px-2 py-0.5 text-[0.68rem] text-ink-soft">Default</span>}
                      {on && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[0.68rem] text-bg">
                          <Check size={11} strokeWidth={3} aria-hidden />
                          Applied
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-xs leading-snug text-ink-soft">{themeHint(id)}</span>
                    {id === "sky" && (
                      <span className="mt-1 block text-xs font-semibold text-ink">
                        Currently {THEMES[skyNow].label}, {HOUR[timeOfDay(now)]}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
