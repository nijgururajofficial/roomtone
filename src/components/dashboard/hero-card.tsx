"use client";

import { format } from "date-fns";
import { Moon, Plus, Search, Sparkles, Sun, Sunset } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { Popover } from "radix-ui";
import { useState, type PointerEvent } from "react";
import { z } from "zod";
import { Landscape } from "@/components/scene/landscape";
import { FOCUS } from "@/components/scene/palette";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { CATEGORY_META } from "@/lib/categories";
import { approxSunset, bedtimeToday, greeting } from "@/lib/dates";
import { useNow, useSceneState, useToday, useTodayStats, type SceneState } from "@/lib/hooks";
import { QUICK_LOGS } from "@/lib/quick-log";
import { useRoomtone } from "@/lib/store";
import { clamp, cn } from "@/lib/utils";

const DESKTOP = "(hover: hover) and (pointer: fine) and (min-width: 1024px)";

function calmLine(scene: SceneState, touched: number) {
  if (scene.focused) return "Deep work is on. Everything else can wait for the timer.";
  if (scene.rainy) return "Rain on the meadow. A good evening for slow chords and a long chapter.";
  if (scene.tired) return "Running a little low today. Pick the smallest kind thing and call it enough.";
  if (scene.celebrate) return "Music, code and pages all touched today. The meadow noticed.";
  switch (scene.time) {
    case "morning":
      return "The light is new. Start with one small thing and let it carry you.";
    case "afternoon":
      return touched ? "Steady afternoon. Keep the pace that feels like yours." : "Quiet so far. Ten minutes of anything counts.";
    case "golden":
      return "The light is going soft. Choose one thing and give it your whole attention.";
    case "night":
      return "The meadow is winding down. Finish gently, or leave it for tomorrow.";
  }
}

function useLightWindow(now: Date, bedtime: string, time: SceneState["time"]) {
  const sunset = approxSunset(now);
  const goldenStart = new Date(sunset.getTime() - 75 * 60_000);
  const goldenEnd = new Date(sunset.getTime() + 30 * 60_000);
  const bed = bedtimeToday(bedtime, now);
  const frac = (a: Date, b: Date) => clamp((now.getTime() - a.getTime()) / (b.getTime() - a.getTime()));
  const fmt = (d: Date) => format(d, "h:mm a");
  switch (time) {
    case "morning": {
      const start = new Date(now);
      start.setHours(5, 0, 0, 0);
      const end = new Date(now);
      end.setHours(11, 0, 0, 0);
      return { icon: Sun, title: "Soft morning", detail: `until ${fmt(end)}`, progress: frac(start, end) };
    }
    case "afternoon": {
      const start = new Date(now);
      start.setHours(11, 0, 0, 0);
      return { icon: Sunset, title: "Golden hour", detail: `begins ${fmt(goldenStart)}`, progress: frac(start, goldenStart) };
    }
    case "golden":
      return { icon: Sunset, title: "Golden hour", detail: `ends ${fmt(goldenEnd)}`, progress: frac(goldenStart, goldenEnd) };
    case "night":
      return now > bed
        ? { icon: Moon, title: "Past lights-low", detail: "rest when you're ready", progress: 1 }
        : { icon: Moon, title: "Lights low", detail: `by ${fmt(bed)}`, progress: frac(goldenEnd, bed) };
  }
}

const IntentionSchema = z.string().trim().min(1, "Write a few words.").max(120, "Keep it under 120 characters.");

function IntentionDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const today = useToday();
  const current = useRoomtone((s) => s.intentions[today] ?? "");
  const setIntention = useRoomtone((s) => s.setIntention);
  const [value, setValue] = useState(current);
  const [error, setError] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Tonight's intention" description="One line you want the evening to be about.">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = IntentionSchema.safeParse(value);
            if (!parsed.success) return setError(parsed.error.issues[0].message);
            setIntention(parsed.data);
            onOpenChange(false);
          }}
        >
          <Field label="Intention">
            <Input
              autoFocus
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError("");
              }}
              placeholder="Play Blackbird slowly, no rushing"
              aria-invalid={!!error}
            />
          </Field>
          {error && (
            <p role="alert" className="text-sm font-medium text-life-ink">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            {current && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setIntention("");
                  onOpenChange(false);
                }}
              >
                Clear
              </Button>
            )}
            <Button type="submit" variant="solid">
              Set intention
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function QuickLogPopover({ dark }: { dark: boolean }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="glass" size="md" className={cn(dark && "bg-[rgba(43,33,53,0.45)] text-[#f7ecf2] hover:bg-[rgba(43,33,53,0.6)]")}>
          <Plus size={17} />
          Log a moment
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="bottom" align="end" sideOffset={10} className="card z-50 w-72 bg-card-strong p-2">
          <p className="px-3 pb-1 pt-2 text-xs font-semibold text-ink-faint">Log a moment</p>
          {QUICK_LOGS.map((q) => {
            const m = CATEGORY_META[q.category];
            const Icon = q.icon;
            return (
              <Popover.Close asChild key={q.id}>
                <button
                  type="button"
                  onClick={() => q.run(useRoomtone.getState())}
                  className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 text-left text-sm hover:bg-well"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: m.tint, color: m.ink }}>
                    <Icon size={16} />
                  </span>
                  {q.label}
                </button>
              </Popover.Close>
            );
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function HeroCard() {
  const scene = useSceneState();
  const now = useNow(30_000);
  const today = useToday();
  const { stats } = useTodayStats();
  const name = useRoomtone((s) => s.settings.name);
  const bedtime = useRoomtone((s) => s.settings.bedtime);
  const intention = useRoomtone((s) => s.intentions[today]);
  const setCommandOpen = useRoomtone((s) => s.setCommandOpen);
  const [intentionOpen, setIntentionOpen] = useState(false);
  const reduce = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, { stiffness: 60, damping: 18 });
  const py = useSpring(rawY, { stiffness: 60, damping: 18 });
  const onMove = (e: PointerEvent<HTMLElement>) => {
    // Desktop only: a real mouse on a wide screen. Touch, pens and small windows keep the scene still.
    if (reduce || e.pointerType !== "mouse" || !window.matchMedia(DESKTOP).matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set(-((e.clientX - r.left) / r.width - 0.5) * 2);
    rawY.set(-((e.clientY - r.top) / r.height - 0.5) * 2);
  };

  const dark = scene.time === "night" && !scene.rainy;
  const light = useLightWindow(now, bedtime, scene.time);
  const LightIcon = light.icon;
  const touched = stats.xp > 0 ? 1 : 0;

  return (
    <section
      aria-label="Today"
      onPointerMove={onMove}
      onPointerLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
      className="@container relative isolate min-h-[560px] overflow-hidden rounded-[var(--radius-hero)] shadow-lift sm:min-h-[540px] xl:h-[min(64vh,680px)] xl:min-h-[500px]"
    >
      <Landscape scene={scene} focus={FOCUS.hero} px={px} py={py} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: dark
            ? "radial-gradient(130% 95% at 0% 0%, rgba(36,27,48,0.72) 0%, rgba(36,27,48,0.36) 40%, rgba(36,27,48,0) 66%)"
            : "radial-gradient(130% 95% at 0% 0%, rgba(255,248,238,0.86) 0%, rgba(255,248,238,0.52) 38%, rgba(255,248,238,0) 64%)",
        }}
      />

      <div className={cn("relative z-10 flex h-full min-h-[inherit] flex-col p-6 sm:p-9 lg:p-11", dark ? "text-[#f7ecf2]" : "text-[#4b2e4f]")}>
        <div className="flex items-start justify-between gap-4">
          <p className={cn("eyebrow flex items-center gap-2", dark ? "text-[#e8d7ec]" : "text-[#6f5472]")}>
            {format(now, "EEEE, MMMM d")}
            <Moon size={14} aria-hidden />
          </p>
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className={cn(
              "hidden h-11 w-72 cursor-pointer items-center gap-3 rounded-full px-4 text-left text-sm backdrop-blur-md transition-colors md:flex",
              dark ? "bg-[rgba(43,33,53,0.42)] text-[#e8d7ec] hover:bg-[rgba(43,33,53,0.55)]" : "bg-[rgba(255,250,244,0.55)] text-[#6f5472] hover:bg-[rgba(255,250,244,0.72)]",
            )}
          >
            <Search size={17} />
            <span className="flex-1">Search your room…</span>
            <kbd className="rounded-md bg-white/40 px-1.5 py-0.5 font-mono text-[0.7rem]">⌘K</kbd>
          </button>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div className="max-w-[30rem]">
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="display text-balance text-[length:clamp(2.5rem,6.6cqw,4rem)] leading-[1.02]"
              style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1, "opsz" 144' }}
            >
              {greeting(scene.time)}, {name}.
            </motion.h1>
            <p className={cn("mt-4 max-w-[24rem] text-[1.02rem] leading-relaxed", dark ? "text-[#eadcee]" : "text-[#5e4361]")}>
              {calmLine(scene, touched)}
            </p>
            {intention && (
              <button
                type="button"
                onClick={() => setIntentionOpen(true)}
                className={cn(
                  "mt-4 flex max-w-full cursor-pointer items-center gap-2.5 rounded-2xl px-4 py-2.5 text-left backdrop-blur-md",
                  dark ? "bg-[rgba(43,33,53,0.4)]" : "bg-[rgba(255,250,244,0.5)]",
                )}
              >
                <Sparkles size={16} className="shrink-0" aria-hidden />
                <span className="display truncate text-lg italic">{intention}</span>
                <span className="sr-only">Edit intention</span>
              </button>
            )}
            <div className="mt-6 flex flex-wrap gap-2.5 md:hidden">
              <QuickLogPopover dark={dark} />
              <Button
                variant="glass"
                onClick={() => setIntentionOpen(true)}
                className={cn(dark && "bg-[rgba(43,33,53,0.45)] text-[#f7ecf2] hover:bg-[rgba(43,33,53,0.6)]")}
              >
                {intention ? "Change intention" : "Set an intention"}
              </Button>
            </div>
          </div>

          <div className="hidden w-60 flex-col items-stretch gap-3 md:flex">
            <div
              className={cn(
                "rounded-[22px] p-4 backdrop-blur-md",
                dark ? "bg-[rgba(43,33,53,0.42)]" : "bg-[rgba(255,250,244,0.5)] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]",
              )}
            >
              <div className="flex items-start gap-3">
                <LightIcon size={20} className="mt-0.5 shrink-0 opacity-80" aria-hidden />
                <div className="text-sm leading-snug">
                  <div className="font-semibold">{light.title}</div>
                  <div className="opacity-80">{light.detail}</div>
                </div>
              </div>
              <div
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/35"
                role="progressbar"
                aria-valuenow={Math.round(light.progress * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${light.title} progress`}
              >
                <motion.div
                  className="h-full w-full rounded-full"
                  style={{ background: dark ? "#e8d7ec" : "linear-gradient(90deg, var(--peach), var(--rose))" }}
                  initial={{ x: "-100%" }}
                  animate={{ x: `${(light.progress - 1) * 100}%` }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
            <QuickLogPopover dark={dark} />
            <Button
              variant="glass"
              onClick={() => setIntentionOpen(true)}
              className={cn(dark && "bg-[rgba(43,33,53,0.45)] text-[#f7ecf2] hover:bg-[rgba(43,33,53,0.6)]")}
            >
              {intention ? "Change intention" : "Set an intention"}
            </Button>
          </div>
        </div>
      </div>
      <IntentionDialog key={`${intentionOpen}`} open={intentionOpen} onOpenChange={setIntentionOpen} />
    </section>
  );
}
