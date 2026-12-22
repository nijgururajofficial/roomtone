"use client";

import { useMemo, useSyncExternalStore } from "react";
import { FOCUS } from "@/components/scene/palette";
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
  const dark = scene.time === "night";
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
            ? "radial-gradient(70% 60% at 50% 45%, rgba(36,27,48,0.55), rgba(36,27,48,0.15) 70%)"
            : "radial-gradient(70% 60% at 50% 45%, rgba(255,248,238,0.6), rgba(255,248,238,0.1) 70%)",
        }}
      />
    </div>
  );
}
