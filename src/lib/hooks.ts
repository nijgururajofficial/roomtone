"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { dayKey, timeOfDay, type TimeOfDay } from "./dates";
import { categoryProgress, hasHarmony, lifeBasics, statsFor } from "./progress";
import { useRoomtone } from "./store";
import type { Category } from "./types";

export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useRoomtone.persist.onFinishHydration(cb),
    () => useRoomtone.persist.hasHydrated(),
    () => false,
  );
}

export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useToday() {
  const now = useNow(60_000);
  return dayKey(now);
}

export function useTodayStats() {
  const logs = useRoomtone((s) => s.logs);
  const goals = useRoomtone((s) => s.settings.goals);
  const today = useToday();
  return useMemo(() => {
    const stats = statsFor(logs, today);
    return { today, stats, progress: categoryProgress(stats, goals), harmony: hasHarmony(stats), goals };
  }, [logs, goals, today]);
}

export type SceneTime = TimeOfDay;

export type SceneState = {
  time: SceneTime;
  rainy: boolean;
  guitar: number;
  singing: boolean;
  code: number;
  focused: boolean;
  reading: number;
  life: number;
  water: number;
  walk: number;
  tired: boolean;
  celebrate: boolean;
  mood: number | null;
  book: { title: string; progress: number } | null;
  stack: number;
  pulse: { category: Category; at: number } | null;
};

export function useSceneState(): SceneState {
  const now = useNow(60_000);
  const { stats, progress, harmony, goals } = useTodayStats();
  const scenePref = useRoomtone((s) => s.settings.scene);
  const timer = useRoomtone((s) => s.timer);
  const books = useRoomtone((s) => s.books);
  const checkIns = useRoomtone((s) => s.checkIns);
  const sceneEvent = useRoomtone((s) => s.sceneEvent);

  return useMemo(() => {
    const auto = timeOfDay(now);
    const time: SceneTime = scenePref === "auto" || scenePref === "rainy" ? auto : scenePref;
    const basics = lifeBasics(stats, goals);
    const reading = books.find((b) => b.status === "reading");
    const finished = books.filter((b) => b.status === "finished").length;
    const today = dayKey(now);
    const checkIn = checkIns.find((c) => c.date === today);
    return {
      time,
      rainy: scenePref === "rainy",
      guitar: progress.guitar,
      singing: stats.singingMin > 0,
      code: progress.code,
      focused: !!timer?.startedAt && timer.kind === "coding",
      reading: progress.reading,
      life: progress.life,
      water: basics.water,
      walk: basics.walk,
      tired: (stats.sleep != null && stats.sleep < 6) || (checkIn?.energy ?? 3) <= 1,
      celebrate: harmony,
      mood: checkIn?.mood ?? null,
      book: reading
        ? { title: reading.title, progress: reading.totalPages ? reading.currentPage / reading.totalPages : 0.4 }
        : null,
      stack: Math.min(5, 2 + finished),
      pulse: sceneEvent ? { category: sceneEvent.category, at: sceneEvent.at } : null,
    };
  }, [now, scenePref, stats, goals, progress, harmony, timer, books, checkIns, sceneEvent]);
}

export function useTimerElapsed() {
  const timer = useRoomtone((s) => s.timer);
  const now = useNow(timer?.startedAt ? 1000 : 60_000);
  if (!timer) return 0;
  return timer.elapsed + (timer.startedAt ? Math.max(0, now.getTime() - timer.startedAt) : 0);
}

export function useMotionOK() {
  const reduce = useReducedMotion();
  return !reduce;
}
