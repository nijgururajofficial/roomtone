"use client";

import { useMemo, useSyncExternalStore } from "react";
import { FOCUS, sceneIsDark } from "@/components/scene/palette";
import { useActiveTheme } from "@/lib/themes";
import { Landscape } from "@/components/scene/landscape";
import { timeOfDay } from "@/lib/dates";
import { useNow, type SceneState } from "@/lib/hooks";

/** The meadow, lived-in and quiet, as a full-screen backdrop for sign-in and first run. */
const subscribeNothing = () => () => {};

export function MeadowBackdrop() {
  // Client only: the scene depends on the local clock, and trig results differ in
  // the last digit between Node and browsers, so server HTML would never match.
  const isClient = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const now = useNow(60_000);
  const scene = useMemo<SceneState>(
    () => ({
      time: timeOfDay(now),
      rainy: false,
      guitar: 0.6,
      singing: false,
      code: 0.5,
      focused: false,
      reading: 0.6,
      life: 0.6,
      water: 0.5,
      walk: 0.5,
      tired: false,
      celebrate: false,
      mood: null,
      book: { title: "", progress: 0.45 },
      stack: 3,
      health: 0,
      creative: 0,
      pulse: null,
    }),
    [now],
  );
  const theme = useActiveTheme();
  const dark = sceneIsDark(theme, scene.time, false);
  return (
    <div
      aria-hidden
      className="fixed inset-0 -z-0"
      style={{ background: "linear-gradient(180deg, #e9dcf3 0%, #f8d9cf 46%, #f3e3c8 62%, #cfe0bf 100%)" }}
    >
      {isClient && <Landscape scene={scene} focus={FOCUS.hero} />}
      <div
        className="absolute inset-0"
        style={{
          background: dark
            ? "radial-gradient(70% 60% at 50% 45%, color-mix(in srgb, var(--scene-dark-scrim) 55%, transparent), color-mix(in srgb, var(--scene-dark-scrim) 15%, transparent) 70%)"
            : "radial-gradient(70% 60% at 50% 45%, color-mix(in srgb, var(--scene-light-scrim) 60%, transparent), color-mix(in srgb, var(--scene-light-scrim) 10%, transparent) 70%)",
        }}
      />
    </div>
  );
}
