"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Popover, Tooltip } from "radix-ui";
import { useMemo, type ReactNode } from "react";
import { SYNC_LABEL } from "@/components/account/sync-status";
import { useAccount } from "@/lib/account";
import { timerLook } from "@/lib/trackers/timer";
import { useTimerElapsed, useXp } from "@/lib/hooks";
import { levelFor } from "@/lib/progress";
import { useRoomtone } from "@/lib/store";
import { cn } from "@/lib/utils";
import { LogoMark } from "./logo";
import { isActive, SETTINGS_NAV, useNav, type NavItem } from "./nav";
import { formatClock, TimerChip } from "./timer-chip";

/** A label beside a rail icon, shown on hover and on keyboard focus. */
function Tip({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={16}
          collisionPadding={12}
          className="rt-tip z-[60] max-w-60 rounded-xl bg-ink px-3 py-1.5 text-[0.84rem] font-semibold text-bg shadow-lift"
        >
          {label}
          <Tooltip.Arrow width={11} height={6} className="fill-ink" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

const ITEM = "relative isolate grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition-colors";

function RailLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Tip label={item.label}>
      <Link
        href={item.href}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={cn(ITEM, active ? "text-ink" : "text-ink-soft hover:bg-well hover:text-ink")}
      >
        {active && (
          <motion.span
            layoutId="rail-active"
            className="absolute inset-0 -z-10 rounded-2xl"
            style={{
              background: "linear-gradient(140deg, var(--guitar-tint), color-mix(in oklab, var(--life-tint) 80%, transparent))",
              boxShadow: "0 10px 22px -14px var(--peach)",
            }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        )}
        <Icon size={21} strokeWidth={active ? 2 : 1.6} aria-hidden />
      </Link>
    </Tip>
  );
}

/** A running practice timer: a tinted button whose label ticks, with the controls one click away. */
function RailTimer() {
  const timer = useRoomtone((s) => s.timer);
  const trackers = useRoomtone((s) => s.trackers);
  const elapsed = useTimerElapsed();
  if (!timer) return null;
  const meta = timerLook(timer, trackers);
  const Icon = meta.icon;
  const running = !!timer.startedAt;
  const label = `${meta.label} · ${formatClock(elapsed)}${running ? "" : " · paused"}`;
  return (
    <Popover.Root>
      <Tip label={label}>
        <Popover.Trigger
          aria-label={`${meta.label} timer${running ? "" : ", paused"}. Show controls`}
          className={cn(ITEM, "cursor-pointer rounded-full")}
          style={{ background: meta.tint, color: meta.ink }}
        >
          <Icon size={19} strokeWidth={1.8} aria-hidden />
          {running && (
            <span
              aria-hidden
              className="rt-beat absolute right-1 top-1 h-2 w-2 rounded-full"
              style={{ background: meta.ink }}
            />
          )}
        </Popover.Trigger>
      </Tip>
      <Popover.Portal>
        <Popover.Content side="right" sideOffset={16} collisionPadding={12} className="card z-[60] w-64 bg-card-strong p-2">
          <TimerChip />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const SYNC_DOT = {
  synced: "var(--sage)",
  saving: "var(--peach)",
  offline: "var(--rose)",
  retrying: "var(--lavender)",
} as const;

/** Avatar with a ring that fills toward the next level and, signed in, a dot for sync. */
function RailProfile() {
  const name = useRoomtone((s) => s.settings.name);
  const xp = useXp();
  const lvl = useMemo(() => levelFor(xp), [xp]);
  const mode = useAccount((s) => s.mode);
  const phase = useAccount((s) => s.phase);
  const sync = useAccount((s) => s.sync.status);

  if (mode === "account" && phase === "loading") {
    return <div aria-hidden className="rt-skeleton mt-1 h-12 w-12 shrink-0 rounded-full" />;
  }

  const syncText = mode === "account" ? SYNC_LABEL[sync].text : null;
  const size = 48;
  const stroke = 2.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <Tip
      label={
        <span className="flex flex-col gap-0.5 py-0.5">
          <span>{name}</span>
          <span className="font-normal opacity-80">
            Level {lvl.level} · {lvl.toNext} XP to the next
          </span>
          {syncText && <span className="font-normal opacity-80">{syncText}</span>}
        </span>
      }
    >
      <Link
        href={SETTINGS_NAV.href}
        aria-label={`${name}, level ${lvl.level}, ${lvl.toNext} XP to the next level.${syncText ? ` ${syncText}.` : ""} Open settings`}
        className="relative mt-1 grid h-12 w-12 shrink-0 place-items-center rounded-full"
      >
        <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--well-strong)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--lavender)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - lvl.ratio)}
            className="transition-[stroke-dashoffset] duration-700"
          />
        </svg>
        <span
          aria-hidden
          className="display grid h-[38px] w-[38px] place-items-center rounded-full text-[1.05rem] text-[#4b2e4f]"
          style={{ background: "radial-gradient(circle at 30% 25%, #ffe9d6, var(--peach) 55%, var(--rose))" }}
        >
          {name.slice(0, 1).toUpperCase()}
        </span>
        {syncText && (
          <span
            aria-hidden
            className={cn(
              "absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-[var(--card-strong)]",
              sync === "saving" && "rt-beat",
            )}
            style={{ background: SYNC_DOT[sync] }}
          />
        )}
      </Link>
    </Tip>
  );
}

const Divider = () => <span aria-hidden className="my-1.5 h-px w-7 shrink-0 bg-line" />;

/**
 * Desktop navigation: a slim rail floating at the left edge. Icons only; each
 * names itself on hover or focus. Phones keep the labelled bottom bar.
 */
export function Sidebar() {
  const pathname = usePathname();
  const nav = useNav();
  return (
    // Labels hold nothing to click, so they close the moment the pointer leaves
    // an icon rather than lingering while you sweep down the rail.
    <Tooltip.Provider delayDuration={120} skipDelayDuration={500} disableHoverableContent>
      <div className="pointer-events-none fixed inset-y-4 left-4 z-40 hidden items-center rail:flex">
        <aside
          aria-label="Roomtone"
          className="rt-rail pointer-events-auto flex max-h-full w-[68px] flex-col items-center gap-1 overflow-y-auto rounded-[26px] bg-card-strong py-3 shadow-lift backdrop-blur-xl"
        >
          <Tip label="Roomtone">
            <Link href="/" aria-label="Roomtone, today" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl">
              <LogoMark size={38} />
            </Link>
          </Tip>
          <Divider />
          <nav aria-label="Main" className="flex flex-col items-center gap-1">
            {nav.start.map((item) => (
              <RailLink key={item.href} item={item} pathname={pathname} />
            ))}
            {/* The categories you track that have a page of their own. */}
            <span aria-hidden className="my-1 h-px w-4 shrink-0 bg-line" />
            {nav.areas.map((item) => (
              <RailLink key={item.href} item={item} pathname={pathname} />
            ))}
            <span aria-hidden className="my-1 h-px w-4 shrink-0 bg-line" />
            {nav.end.map((item) => (
              <RailLink key={item.href} item={item} pathname={pathname} />
            ))}
          </nav>
          <Divider />
          <RailTimer />
          <RailLink item={SETTINGS_NAV} pathname={pathname} />
          <RailProfile />
        </aside>
      </div>
    </Tooltip.Provider>
  );
}
