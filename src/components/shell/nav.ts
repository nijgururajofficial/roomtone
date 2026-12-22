import { Archive, BookOpen, CalendarDays, CodeXml, Feather, Guitar, House, Leaf, Settings, Shapes, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV: NavItem[] = [
  { href: "/", label: "Today", icon: House },
  { href: "/plan", label: "Plan", icon: CalendarDays },
  { href: "/music", label: "Music", icon: Guitar },
  { href: "/code", label: "Code", icon: CodeXml },
  { href: "/reading", label: "Reading", icon: BookOpen },
  { href: "/life", label: "Life", icon: Leaf },
  { href: "/journal", label: "Journal", icon: Feather },
  { href: "/trackers", label: "Trackers", icon: Shapes },
  { href: "/archive", label: "Archive", icon: Archive },
];

export const SETTINGS_NAV: NavItem = { href: "/settings", label: "Settings", icon: Settings };

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
