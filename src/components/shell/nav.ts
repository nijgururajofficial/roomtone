import { Archive, BookOpen, CalendarDays, CodeXml, Feather, Guitar, House, Leaf, Settings, Shapes, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { useRoomtone } from "@/lib/store";
import { listedTrackers } from "@/lib/trackers/progress";
import type { Area } from "@/lib/types";

export type NavItem = { href: string; label: string; icon: LucideIcon; area?: Area };

/**
 * Categories with a page of their own, where their richer tools live (songs,
 * projects, books, sleep). Other categories live on Trackers.
 */
export const AREA_PAGES: Partial<Record<Area, string>> = { music: "/music", code: "/code", reading: "/reading", life: "/life" };

const AREA_NAV: NavItem[] = [
  { href: "/music", label: "Music", icon: Guitar, area: "music" },
  { href: "/code", label: "Code", icon: CodeXml, area: "code" },
  { href: "/reading", label: "Reading", icon: BookOpen, area: "reading" },
  { href: "/life", label: "Life", icon: Leaf, area: "life" },
];

const START: NavItem[] = [
  { href: "/", label: "Today", icon: House },
  { href: "/plan", label: "Plan", icon: CalendarDays },
  { href: "/trackers", label: "Trackers", icon: Shapes },
];
const END: NavItem[] = [
  { href: "/journal", label: "Journal", icon: Feather },
  { href: "/archive", label: "Archive", icon: Archive },
];

/** Every page, for search. */
export const NAV: NavItem[] = [...START, ...AREA_NAV, ...END];

export const SETTINGS_NAV: NavItem = { href: "/settings", label: "Settings", icon: Settings };

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/**
 * The navigation someone sees: category pages appear only for categories they
 * track (Life is always there), so the nav grows with their trackers instead of
 * listing every category up front. A category page stays while you're on it.
 */
export function useNav(): { start: NavItem[]; areas: NavItem[]; end: NavItem[] } {
  const trackers = useRoomtone((s) => s.trackers);
  const pathname = usePathname();
  return useMemo(() => {
    const tracked = new Set<Area>(["life", ...listedTrackers(trackers).map((t) => t.area)]);
    const areas = AREA_NAV.filter((n) => tracked.has(n.area!) || isActive(pathname, n.href));
    return { start: START, areas, end: END };
  }, [trackers, pathname]);
}
