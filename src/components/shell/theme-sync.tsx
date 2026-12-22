"use client";

import { useEffect } from "react";
import { useNow } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { resolveTheme, THEMES } from "@/lib/themes";
import { THEME_IDS } from "@/lib/types";

export function ThemeSync() {
  const pref = useRoomtone((s) => s.settings.theme);
  const now = useNow(60_000);
  const theme = resolveTheme(pref, now);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMES[theme].chrome);
  }, [theme]);
  return null;
}

/** Runs before paint so the saved theme shows without a flash. */
export const THEME_BOOT = `try{var s=JSON.parse(localStorage.getItem('roomtone')||'{}').state;var t=(s&&s.settings&&s.settings.theme)||'cream';if(t==='sky'){var h=new Date().getHours();t=(h>=20||h<5)?'plum':'cream'}if(${JSON.stringify(THEME_IDS)}.indexOf(t)<0)t='cream';document.documentElement.dataset.theme=t}catch(e){}`;
