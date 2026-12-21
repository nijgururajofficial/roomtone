"use client";

import { useEffect } from "react";
import { timeOfDay } from "@/lib/dates";
import { useNow } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";

export function ThemeSync() {
  const pref = useRoomtone((s) => s.settings.theme);
  const now = useNow(60_000);
  const theme = pref === "sky" ? (timeOfDay(now) === "night" ? "plum" : "cream") : pref;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "plum" ? "#2b2135" : "#fff8ee");
  }, [theme]);
  return null;
}

/** Runs before paint so the saved theme shows without a flash. */
export const THEME_BOOT = `try{var s=JSON.parse(localStorage.getItem('roomtone')||'{}').state;var t=(s&&s.settings&&s.settings.theme)||'cream';if(t==='sky'){var h=new Date().getHours();t=(h>=20||h<5)?'plum':'cream'}document.documentElement.dataset.theme=t}catch(e){}`;
