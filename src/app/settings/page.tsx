"use client";

import { formatDistanceToNow } from "date-fns";
import { CloudRain, Download, LogOut, Moon, RefreshCw, Sparkles, Sun, Sunrise, Sunset } from "lucide-react";
import { Suspense, useState } from "react";
import { PasswordCard } from "@/components/account/password-card";
import { SyncStatus } from "@/components/account/sync-status";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { SectionHead } from "@/components/ui/section";
import { useAccount } from "@/lib/account";
import { useNow } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import { leaveDemo, reloadTo } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";
import type { Goals, ScenePref, ThemePref } from "@/lib/types";
import { THEME_CHOICES, THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

function themeName(pref: ThemePref) {
  return pref === "sky" ? "Follow the sky" : THEMES[pref].label;
}

function themeHint(pref: ThemePref) {
  return pref === "sky" ? "Cream by day, Plum after dark." : THEMES[pref].hint;
}

/** A thumbnail of the room: its ground, a card, its heading face and three of its colors. */
function ThemeSwatch({ pref }: { pref: ThemePref }) {
  if (pref === "sky") {
    return (
      <span
        aria-hidden
        className="h-14 w-14 shrink-0 rounded-2xl shadow-[inset_0_0_0_1px_var(--line)]"
        style={{ background: "linear-gradient(135deg, #fff8ee 50%, #2b2135 50%)" }}
      />
    );
  }
  const t = THEMES[pref].preview;
  return (
    <span
      aria-hidden
      className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl shadow-[inset_0_0_0_1px_var(--line)]"
      style={{ background: t.bg }}
    >
      <span className="grid h-8 w-10 place-items-center rounded-lg text-[1.05rem] leading-none" style={{ background: t.card, color: t.ink, fontFamily: t.font }}>
        Aa
      </span>
      <span className="flex gap-1">
        {t.accents.map((c) => (
          <span key={c} className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
        ))}
      </span>
    </span>
  );
}

const SCENES: { id: ScenePref; label: string; icon: typeof Sun }[] = [
  { id: "auto", label: "Match the clock", icon: Sparkles },
  { id: "morning", label: "Morning", icon: Sunrise },
  { id: "afternoon", label: "Afternoon", icon: Sun },
  { id: "golden", label: "Golden hour", icon: Sunset },
  { id: "night", label: "Plum night", icon: Moon },
  { id: "rainy", label: "Rainy", icon: CloudRain },
];

const GOALS: { key: keyof Goals; label: string; min: number; max: number; step: number; unit: string }[] = [
  { key: "guitarMin", label: "Music practice", min: 5, max: 120, step: 5, unit: "min" },
  { key: "codeMin", label: "Deep work", min: 30, max: 360, step: 15, unit: "min" },
  { key: "pages", label: "Reading", min: 5, max: 100, step: 5, unit: "pages" },
  { key: "sleepHours", label: "Sleep", min: 5, max: 10, step: 0.5, unit: "hours" },
  { key: "water", label: "Water", min: 2, max: 12, step: 1, unit: "glasses" },
  { key: "walkMin", label: "Walk", min: 5, max: 90, step: 5, unit: "min" },
];

const Name = z.string().trim().min(1).max(40);

function ConfirmDialog({ title, description, action, onConfirm, trigger }: { title: string; description: string; action: string; onConfirm: () => void; trigger: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={title} description={description}>
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">Keep my data</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="solid" onClick={onConfirm}>
              {action}
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AccountCard() {
  const mode = useAccount((s) => s.mode);
  const user = useAccount((s) => s.user);
  const lastSyncedAt = useAccount((s) => s.sync.lastSyncedAt);
  const { syncNow, signOut } = useAccount((s) => s.actions);
  const [unsynced, setUnsynced] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  useNow(30_000);

  if (mode !== "account") {
    return (
      <Card className="p-6 sm:p-7">
        <SectionHead
          title="Account"
          lead={
            supabaseConfigured
              ? "You're looking around the demo. Nothing here is saved to an account."
              : "Accounts aren't set up on this copy of Roomtone, so everything stays in this browser."
          }
        />
        {supabaseConfigured && (
          <Button
            variant="solid"
            onClick={() => {
              leaveDemo();
              reloadTo("/sign-in");
            }}
          >
            Sign in to keep your meadow
          </Button>
        )}
      </Card>
    );
  }

  const leave = async (force: boolean) => {
    setLeaving(true);
    const res = await signOut(force);
    if (res && res.unsynced > 0) {
      setUnsynced(res.unsynced);
      setLeaving(false);
    }
  };

  return (
    <Card className="p-6 sm:p-7">
      <SectionHead title="Account" lead={user?.email ? `Signed in as ${user.email}.` : "Signed in."} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <SyncStatus className="text-sm text-ink-soft" />
        {lastSyncedAt && (
          <span className="text-sm text-ink-faint">Last synced {formatDistanceToNow(lastSyncedAt, { addSuffix: true })}</span>
        )}
        <div className="ml-auto flex gap-2">
          <Button variant="soft" onClick={syncNow}>
            <RefreshCw size={15} aria-hidden /> Sync now
          </Button>
          <Button variant="ghost" onClick={() => void leave(false)} disabled={leaving}>
            <LogOut size={15} aria-hidden /> {leaving ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </div>
      {unsynced !== null && (
        <div role="alert" className="mt-5 rounded-[22px] bg-[var(--life-tint)] p-4 text-sm text-[var(--life-ink)]">
          <p>
            {unsynced === 1 ? "1 change hasn't" : `${unsynced} changes haven't`} reached your account yet, probably because
            you&apos;re offline. Signing out now removes {unsynced === 1 ? "it" : "them"} from this device.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="soft" onClick={() => setUnsynced(null)}>
              Stay signed in
            </Button>
            <Button variant="ghost" onClick={() => void leave(true)}>
              Sign out anyway
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function SettingsPage() {
  const settings = useRoomtone((s) => s.settings);
  const update = useRoomtone((s) => s.updateSettings);
  const resetDemo = useRoomtone((s) => s.resetDemo);
  const startFresh = useRoomtone((s) => s.startFresh);
  const [name, setName] = useState(settings.name);
  const inAccount = useAccount((s) => s.mode === "account");

  const exportData = () => {
    const raw = localStorage.getItem(useRoomtone.persist.getOptions().name ?? "roomtone") ?? "{}";
    const blob = new Blob([raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roomtone-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="px-1 pt-2">
        <h1 className="display text-[2.8rem] leading-none">Settings</h1>
        <p className="mt-2 text-ink-soft">
          {inAccount ? "Make the room yours. Changes sync to your account." : "Make the room yours. Everything stays in this browser."}
        </p>
      </div>

      <AccountCard />
      <Suspense>
        <PasswordCard />
      </Suspense>

      <Card className="p-6 sm:p-7">
        <SectionHead title="You" />
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = Name.safeParse(name);
            if (parsed.success) update({ name: parsed.data });
          }}
        >
          <Field label="What should Roomtone call you?" className="flex-1">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button type="submit" variant={name.trim() !== settings.name ? "solid" : "soft"} className="self-end" disabled={!name.trim() || name.trim() === settings.name}>
            Save
          </Button>
        </form>
      </Card>

      <Card className="p-6 sm:p-7">
        <SectionHead title="Theme" lead="Cream is the default. The other rooms change the colors, the type, the meadow and how progress is drawn." />
        <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {THEME_CHOICES.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={settings.theme === id}
              onClick={() => update({ theme: id })}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-[22px] p-3 text-left transition-all",
                settings.theme === id ? "bg-card-strong shadow-soft ring-2 ring-[var(--focus)]" : "bg-well hover:bg-well-strong",
              )}
            >
              <ThemeSwatch pref={id} />
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-x-2 font-semibold">
                  {themeName(id)}
                  {id === "cream" && <span className="rounded-full bg-well-strong px-2 py-0.5 text-[0.68rem] font-semibold text-ink-soft">Default</span>}
                </span>
                <span className="block text-xs leading-snug text-ink-soft">{themeHint(id)}</span>
              </span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-6 sm:p-7">
        <SectionHead title="Meadow" lead="The scene follows the clock, or you can hold it at a favorite hour." />
        <div role="radiogroup" aria-label="Scene" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SCENES.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={settings.scene === s.id}
                onClick={() => update({ scene: s.id })}
                className={cn(
                  "flex h-12 cursor-pointer items-center gap-2.5 rounded-2xl px-4 text-sm font-semibold transition-all",
                  settings.scene === s.id ? "bg-card-strong text-ink shadow-soft ring-2 ring-lavender" : "bg-well text-ink-soft hover:text-ink",
                )}
              >
                <Icon size={17} aria-hidden /> {s.label}
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="p-6 sm:p-7">
        <SectionHead title="Daily goals" lead="Set them where a normal day lands, not a perfect one." />
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {GOALS.map((g) => (
            <label key={g.key} className="block">
              <span className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-ink-soft">{g.label}</span>
                <span className="display text-lg tabular">
                  {settings.goals[g.key]} <span className="font-sans text-xs text-ink-soft">{g.unit}</span>
                </span>
              </span>
              <input
                type="range"
                min={g.min}
                max={g.max}
                step={g.step}
                value={settings.goals[g.key]}
                onChange={(e) => update({ goals: { ...settings.goals, [g.key]: Number(e.target.value) } })}
                className="rt-range mt-3 w-full"
                aria-label={`${g.label} goal`}
              />
            </label>
          ))}
        </div>
        <Field label="Lights-low time" className="mt-6 max-w-48">
          <Input type="time" value={settings.bedtime} onChange={(e) => e.target.value && update({ bedtime: e.target.value })} />
        </Field>
      </Card>

      <Card className="p-6 sm:p-7">
        <SectionHead
          title="Your data"
          lead={inAccount ? "Saved to your account, with a copy in this browser for quick, offline use." : "Stored only in this browser's local storage."}
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={exportData}>
            <Download size={16} /> Export as JSON
          </Button>
          {!inAccount && (
          <ConfirmDialog
            title="Reset to demo data?"
            description="This replaces everything with the sample meadow: Maya, her songs, books and two weeks of history. Your current entries will be gone."
            action="Reset to demo"
            onConfirm={resetDemo}
            trigger={<Button variant="ghost">Reset to demo data</Button>}
          />
          )}
          <ConfirmDialog
            title="Start fresh?"
            description={
              inAccount
                ? "This clears every log, task, song, book and journal entry from your account, on every device. Export first if you want a copy."
                : "This clears every log, task, song, book and journal entry so you can begin with an empty room. Export first if you want a copy."
            }
            action="Clear and start fresh"
            onConfirm={() => startFresh({ keepName: inAccount })}
            trigger={<Button variant="ghost">Start fresh</Button>}
          />
        </div>
      </Card>
    </div>
  );
}
