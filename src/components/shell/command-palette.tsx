"use client";

import { useRouter } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { BookOpen, CircleCheck, CornerDownLeft, EighthNotes, Moon, Palette, Plus, Search, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CATEGORY_META } from "@/lib/categories";
import { QUICK_LOGS } from "@/lib/quick-log";
import { useRoomtone } from "@/lib/store";
import { THEME_CHOICES, THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";
import { NAV, SETTINGS_NAV } from "./nav";

type Item = { id: string; group: string; label: string; hint?: string; icon: LucideIcon; color?: string; run: () => void };

export function CommandPalette() {
  const open = useRoomtone((s) => s.commandOpen);
  const setOpen = useRoomtone((s) => s.setCommandOpen);
  const tasks = useRoomtone((s) => s.tasks);
  const songs = useRoomtone((s) => s.songs);
  const books = useRoomtone((s) => s.books);
  const theme = useRoomtone((s) => s.settings.theme);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useRoomtone.getState().commandOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const items = useMemo<Item[]>(() => {
    const st = () => useRoomtone.getState();
    const go = (href: string) => () => router.push(href);
    const list: Item[] = [
      ...[...NAV, SETTINGS_NAV].map((n) => ({ id: `nav-${n.href}`, group: "Go to", label: n.label, icon: n.icon, run: go(n.href) })),
      ...QUICK_LOGS.map((q) => ({
        id: `log-${q.id}`,
        group: "Log a moment",
        label: q.label,
        icon: q.icon,
        color: CATEGORY_META[q.category].color,
        run: () => q.run(st()),
      })),
      ...THEME_CHOICES.filter((id) => id !== theme).map((id) => ({
        id: `theme-${id}`,
        group: "Theme",
        label: id === "sky" ? "Follow the sky" : `Use ${THEMES[id].label}`,
        hint: id === "cream" ? "Default" : undefined,
        icon: id === "sky" ? Sun : id === "plum" ? Moon : Palette,
        run: () => st().updateSettings({ theme: id }),
      })),
      { id: "add-task", group: "Room", label: "Add a gentle task", icon: Plus, run: go("/plan") },
      ...tasks
        .filter((t) => !t.done)
        .map((t) => ({
          id: `task-${t.id}`,
          group: "Tasks",
          label: t.title,
          hint: "Mark done",
          icon: CircleCheck,
          color: CATEGORY_META[t.category].color,
          run: () => st().toggleTask(t.id),
        })),
      ...songs.map((s) => ({ id: `song-${s.id}`, group: "Songs", label: s.title, hint: s.artist, icon: EighthNotes, run: go("/music") })),
      ...books.map((b) => ({ id: `book-${b.id}`, group: "Books", label: b.title, hint: b.author, icon: BookOpen, run: go("/reading") })),
    ];
    return list;
  }, [router, tasks, songs, books, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q ? items.filter((i) => `${i.label} ${i.hint ?? ""} ${i.group}`.toLowerCase().includes(q)) : items.filter((i) => i.group !== "Songs" && i.group !== "Books");
    return base.slice(0, 40);
  }, [items, query]);

  const run = (item: Item) => {
    setOpen(false);
    setQuery("");
    item.run();
  };

  let lastGroup = "";
  return (
    <D.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setQuery("");
        setActive(0);
      }}
    >
      <D.Portal>
        <D.Overlay className="rt-overlay fixed inset-0 z-50 bg-[color-mix(in_srgb,var(--scene-dark-scrim)_28%,transparent)] backdrop-blur-[6px]" />
        <D.Content
          className="rt-drop card fixed left-1/2 top-[14vh] z-50 w-[min(92vw,36rem)] -translate-x-1/2 overflow-hidden bg-card-strong p-0"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(filtered.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter" && filtered[active]) {
              e.preventDefault();
              run(filtered[active]);
            }
          }}
        >
          <D.Title className="sr-only">Search your room</D.Title>
          <D.Description className="sr-only">Jump to a page, log a moment, or find a task, song or book.</D.Description>
          <div className="flex items-center gap-3 border-b border-line px-5">
            <Search size={18} className="text-ink-soft" />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              placeholder="Search your room…"
              aria-label="Search your room"
              role="combobox"
              aria-expanded="true"
              aria-controls="rt-command-list"
              aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
              className="h-16 flex-1 bg-transparent text-base outline-none placeholder:text-ink-faint focus-visible:outline-none"
            />
            <kbd className="rounded-lg bg-well px-2 py-1 font-mono text-[0.7rem] text-ink-soft">esc</kbd>
          </div>
          <ul id="rt-command-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
            {filtered.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-soft">Nothing here by that name. Try a page, a song or a book.</li>}
            {filtered.map((item, i) => {
              const header = item.group !== lastGroup ? item.group : null;
              lastGroup = item.group;
              const Icon = item.icon;
              return (
                <li key={item.id} role="presentation">
                  {header && <div className="px-3 pb-1 pt-3 text-xs font-semibold text-ink-faint">{header}</div>}
                  <div
                    id={`cmd-${item.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => setActive(i)}
                    onClick={() => run(item)}
                    className={cn("flex h-12 cursor-pointer items-center gap-3 rounded-2xl px-3", i === active && "bg-well-strong")}
                  >
                    <span
                      className="grid h-8 w-8 place-items-center rounded-full"
                      style={{ background: item.color ? `color-mix(in oklab, ${item.color} 45%, transparent)` : "var(--well)" }}
                    >
                      <Icon size={16} strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[0.95rem]">{item.label}</span>
                    {item.hint && <span className="truncate text-xs text-ink-faint">{item.hint}</span>}
                    {i === active && <CornerDownLeft size={14} className="text-ink-faint" />}
                  </div>
                </li>
              );
            })}
          </ul>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
