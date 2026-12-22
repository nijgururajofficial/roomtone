"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Popover } from "radix-ui";
import { Ellipsis, Search } from "lucide-react";
import { useRoomtone } from "@/lib/store";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo";
import { isActive, SETTINGS_NAV, useNav } from "./nav";
import { TimerChip } from "./timer-chip";

/** Always in the bar; your category pages, Archive and Settings sit under More. */
const PRIMARY = ["/", "/plan", "/trackers", "/journal"];

export function MobileTopBar() {
  const setOpen = useRoomtone((s) => s.setCommandOpen);
  return (
    <header className="flex items-center justify-between px-5 pb-2 pt-[max(env(safe-area-inset-top),1rem)] rail:hidden">
      <Link href="/" className="flex items-center gap-2" aria-label="Roomtone, today">
        <LogoMark size={36} />
        <span className="display text-2xl">Roomtone</span>
      </Link>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-card shadow-soft"
        aria-label="Search your room"
      >
        <Search size={19} />
      </button>
    </header>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const timer = useRoomtone((s) => s.timer);
  const { start, areas, end } = useNav();
  const all = [...start, ...end];
  const primary = PRIMARY.map((href) => all.find((n) => n.href === href)!);
  const more = [...areas, ...all.filter((n) => !PRIMARY.includes(n.href)), SETTINGS_NAV];
  const moreActive = more.some((m) => isActive(pathname, m.href));
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] rail:hidden">
      {timer && <TimerChip className="card mx-auto mb-2 max-w-sm" />}
      <nav aria-label="Main" className="card mx-auto flex max-w-md items-center justify-between px-2 py-1.5">
        {primary.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-14 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[0.68rem] font-semibold",
                active ? "bg-guitar-tint text-ink" : "text-ink-soft",
              )}
            >
              <Icon size={20} strokeWidth={active ? 2 : 1.6} />
              {item.label}
            </Link>
          );
        })}
        <Popover.Root>
          <Popover.Trigger
            className={cn(
              "flex min-w-14 cursor-pointer flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[0.68rem] font-semibold",
              moreActive ? "bg-guitar-tint text-ink" : "text-ink-soft",
            )}
          >
            <Ellipsis size={20} />
            More
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content side="top" align="end" sideOffset={12} className="card z-50 w-52 bg-card-strong p-2">
              {more.map((item) => {
                const Icon = item.icon;
                return (
                  <Popover.Close asChild key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex h-11 items-center gap-3 rounded-2xl px-3 text-sm",
                        isActive(pathname, item.href) ? "bg-guitar-tint font-semibold" : "hover:bg-well",
                      )}
                    >
                      <Icon size={18} strokeWidth={1.7} />
                      {item.label}
                    </Link>
                  </Popover.Close>
                );
              })}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </nav>
    </div>
  );
}
