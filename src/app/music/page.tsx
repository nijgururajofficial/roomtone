"use client";

import { ChevronLeft, ChevronRight, Pencil, Plus, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { Metronome } from "@/components/metronome";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { AreaTrackers } from "@/components/trackers/area-trackers";
import { PracticeTimer } from "@/components/practice-timer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckCircle } from "@/components/ui/check";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Chip } from "@/components/ui/pill";
import { SectionHead } from "@/components/ui/section";
import { WeekBars } from "@/components/week-bars";
import { lastNDays } from "@/lib/dates";
import { useToday, useTodayStats } from "@/lib/hooks";
import { daysTouched, statsFor } from "@/lib/progress";
import { SINGING_EXERCISES } from "@/lib/seed";
import { useRoomtone } from "@/lib/store";
import type { Song, SongStatus, TonePreset } from "@/lib/types";
import { formatMinutes } from "@/lib/utils";

const EMPTY: string[] = [];

const STATUSES: { id: SongStatus; label: string; lead: string }[] = [
  { id: "learning", label: "Learning", lead: "Slow and patient" },
  { id: "polishing", label: "Polishing", lead: "Smoothing the edges" },
  { id: "performable", label: "Performable", lead: "Ready for a friend" },
];

const SongForm = z.object({ title: z.string().trim().min(1).max(80), artist: z.string().trim().max(80) });

function AddSongDialog() {
  const addSong = useRoomtone((s) => s.addSong);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [status, setStatus] = useState<SongStatus>("learning");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="soft" size="sm">
          <Plus size={15} /> Add a song
        </Button>
      </DialogTrigger>
      <DialogContent title="Add a song" description="Something you'd love to play by the fire.">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = SongForm.safeParse({ title, artist });
            if (!parsed.success) return;
            addSong({ title: parsed.data.title, artist: parsed.data.artist || undefined, status, progress: status === "performable" ? 100 : 10 });
            setTitle("");
            setArtist("");
            setOpen(false);
          }}
        >
          <Field label="Song">
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Vincent" />
          </Field>
          <Field label="Artist">
            <Input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Optional" />
          </Field>
          <Field label="Where it stands">
            <Select value={status} onChange={(e) => setStatus(e.target.value as SongStatus)}>
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" variant="solid" className="self-end" disabled={!title.trim()}>
            Add song
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SongCard({ song }: { song: Song }) {
  const update = useRoomtone((s) => s.updateSong);
  const remove = useRoomtone((s) => s.removeSong);
  const idx = STATUSES.findIndex((s) => s.id === song.status);
  const move = (dir: -1 | 1) => {
    const next = STATUSES[idx + dir];
    if (!next) return;
    update(song.id, { status: next.id, progress: next.id === "performable" ? 100 : Math.min(song.progress, 90) });
  };
  return (
    <motion.li layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="rounded-[22px] bg-card-strong p-4 shadow-[inset_0_1px_0_var(--card-edge)]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="display truncate text-xl leading-tight">{song.title}</p>
          {song.artist && <p className="truncate text-sm text-ink-soft">{song.artist}</p>}
        </div>
        <button
          type="button"
          onClick={() => remove(song.id)}
          className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-faint hover:bg-well hover:text-ink"
          aria-label={`Remove ${song.title}`}
        >
          <Trash size={15} />
        </button>
      </div>
      {song.toneNotes && <p className="mt-2 text-xs text-ink-soft">{song.toneNotes}</p>}
      <label className="mt-3 block">
        <span className="flex justify-between text-xs text-ink-soft">
          <span>How it feels</span>
          <span className="font-semibold tabular text-ink">{song.progress}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={song.progress}
          onChange={(e) => update(song.id, { progress: Number(e.target.value) })}
          className="rt-range mt-2 w-full"
          style={{ ["--thumb" as string]: "var(--peach)", background: `linear-gradient(90deg, var(--peach) ${song.progress}%, var(--well-strong) ${song.progress}%)` }}
          aria-label={`${song.title} progress`}
        />
      </label>
      <div className="mt-3 flex justify-between">
        <Button size="sm" variant="ghost" onClick={() => move(-1)} disabled={idx === 0} aria-label={`Move ${song.title} back`}>
          <ChevronLeft size={15} /> {STATUSES[idx - 1]?.label ?? ""}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => move(1)} disabled={idx === STATUSES.length - 1} aria-label={`Move ${song.title} forward`}>
          {STATUSES[idx + 1]?.label ?? ""} <ChevronRight size={15} />
        </Button>
      </div>
    </motion.li>
  );
}

const ToneForm = z.object({
  name: z.string().trim().min(1).max(60),
  amp: z.string().trim().max(60),
  pickup: z.string().trim().max(40),
  fx: z.string().trim().max(80),
  notes: z.string().trim().max(400),
});

function ToneDialog({ tone, trigger }: { tone?: TonePreset; trigger: React.ReactNode }) {
  const addTone = useRoomtone((s) => s.addTone);
  const updateTone = useRoomtone((s) => s.updateTone);
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({
    name: tone?.name ?? "",
    amp: tone?.amp ?? "",
    pickup: tone?.pickup ?? "Neck",
    fx: tone?.fx ?? "",
    notes: tone?.notes ?? "",
    drive: tone?.drive ?? 2,
    bass: tone?.bass ?? 5,
    mid: tone?.mid ?? 5,
    treble: tone?.treble ?? 5,
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV((cur) => ({ ...cur, [k]: ["drive", "bass", "mid", "treble"].includes(k) ? Number(e.target.value) : e.target.value }));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent title={tone ? `Edit ${tone.name}` : "New tone"} description="Write it down once, find it again in a second.">
        <form
          className="grid grid-cols-2 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = ToneForm.safeParse(v);
            if (!parsed.success) return;
            const data = { ...parsed.data, notes: parsed.data.notes || undefined, drive: v.drive, bass: v.bass, mid: v.mid, treble: v.treble };
            if (tone) updateTone(tone.id, data);
            else addTone(data);
            setOpen(false);
          }}
        >
          <Field label="Name" className="col-span-2">
            <Input value={v.name} onChange={set("name")} placeholder="Warm fingerstyle" autoFocus />
          </Field>
          <Field label="Amp model">
            <Input value={v.amp} onChange={set("amp")} placeholder="Clean combo" />
          </Field>
          <Field label="Pickup">
            <Select value={v.pickup} onChange={set("pickup")}>
              {["Neck", "Middle", "Bridge", "Neck + bridge", "Piezo blend"].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </Select>
          </Field>
          {(["drive", "bass", "mid", "treble"] as const).map((k) => (
            <Field key={k} label={`${k[0].toUpperCase()}${k.slice(1)}: ${v[k]}`}>
              <input type="range" min={0} max={10} value={v[k]} onChange={set(k)} className="rt-range mt-2 w-full" style={{ ["--thumb" as string]: "var(--lavender)" }} />
            </Field>
          ))}
          <Field label="Effects" className="col-span-2">
            <Input value={v.fx} onChange={set("fx")} placeholder="Plate reverb, 25%" />
          </Field>
          <Field label="Notes" className="col-span-2">
            <Textarea value={v.notes} onChange={set("notes")} placeholder="What makes it sing" className="min-h-20" />
          </Field>
          <Button type="submit" variant="solid" className="col-span-2 justify-self-end" disabled={!v.name.trim()}>
            {tone ? "Save tone" : "Add tone"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Knob({ label, value }: { label: string; value: number }) {
  const angle = -135 + (value / 10) * 270;
  return (
    <div className="flex flex-col items-center gap-1" role="img" aria-label={`${label} ${value} of 10`}>
      <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden>
        <circle cx="19" cy="19" r="15" fill="var(--card-strong)" stroke="var(--line)" />
        <path
          d={`M ${19 + 15 * Math.cos((-225 * Math.PI) / 180)} ${19 + 15 * Math.sin((-225 * Math.PI) / 180)} A 15 15 0 ${value > 6.67 ? 1 : 0} 1 ${19 + 15 * Math.cos(((angle - 90) * Math.PI) / 180)} ${19 + 15 * Math.sin(((angle - 90) * Math.PI) / 180)}`}
          fill="none"
          stroke="var(--code-chart)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line x1="19" y1="19" x2={19 + 9 * Math.cos(((angle - 90) * Math.PI) / 180)} y2={19 + 9 * Math.sin(((angle - 90) * Math.PI) / 180)} stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="text-[0.68rem] font-semibold text-ink-soft">{label}</span>
    </div>
  );
}

export default function MusicPage() {
  const { stats } = useTodayStats();
  const today = useToday();
  const logs = useRoomtone((s) => s.logs);
  const goals = useRoomtone((s) => s.settings.goals);
  const songs = useRoomtone((s) => s.songs);
  const tones = useRoomtone((s) => s.tones);
  const removeTone = useRoomtone((s) => s.removeTone);
  const singingDone = useRoomtone((s) => s.singingDone[today]) ?? EMPTY;
  const toggleSinging = useRoomtone((s) => s.toggleSinging);

  const week = useMemo(() => {
    const days = lastNDays(7);
    return { days, values: days.map((d) => { const s = statsFor(logs, d); return s.guitarMin + s.singingMin; }), touched: daysTouched(logs, "guitar") };
  }, [logs]);

  const practiced = stats.guitarMin + stats.singingMin;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Music" lead="Guitar by the tree, a voice warming up with the evening. Every minute warms the string lights." focus={PAGE_FOCUS.music}>
        <div className="flex flex-wrap gap-2">
          <Chip>{formatMinutes(practiced)} today</Chip>
          <Chip>Played {week.touched} of the last 7 days</Chip>
        </div>
      </PageHeader>

      <AreaTrackers area="music" />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card tint="var(--guitar-tint)" className="p-6 sm:p-7">
          <SectionHead title="Practice" lead="Start a timer, or log what you already played." />
          <PracticeTimer kinds={["guitar", "singing"]} labelPlaceholder="Focus, e.g. Travis picking at 70 bpm" />
        </Card>
        <Card tint="var(--code-tint)" className="p-6 sm:p-7">
          <SectionHead title="Metronome" lead="Slow is smooth. Smooth gets fast on its own." />
          <Metronome />
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="p-6 sm:p-7">
          <SectionHead title="Practice rhythm" lead="Guitar and singing minutes, last seven days" />
          <WeekBars days={week.days} values={week.values} color="var(--guitar-chart)" goal={goals.guitarMin} format={(v) => formatMinutes(v)} title="Practice minutes per day" />
        </Card>
        <Card className="p-6 sm:p-7">
          <SectionHead title="Singing warm-ups" lead={`${singingDone.length} of ${SINGING_EXERCISES.length} today`} />
          <ul>
            {SINGING_EXERCISES.map((ex) => {
              const done = singingDone.includes(ex.id);
              return (
                <li key={ex.id} className="flex items-center gap-1 border-b border-dashed border-line last:border-0">
                  <CheckCircle checked={done} onToggle={() => toggleSinging(ex.id)} label={ex.label} color="var(--lavender)" className="-ml-2" />
                  <span className={done ? "text-ink-faint line-through" : ""}>{ex.label}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <section aria-labelledby="queue-title">
        <SectionHead id="queue-title" title="Song queue" lead="From first chords to playing it for someone" action={<AddSongDialog />} className="px-1" />
        <div className="grid gap-4 md:grid-cols-3">
          {STATUSES.map((st) => {
            const list = songs.filter((s) => s.status === st.id);
            return (
              <Card key={st.id} className="p-4 sm:p-5">
                <div className="mb-3 flex items-baseline justify-between px-1">
                  <h3 className="display text-xl">{st.label}</h3>
                  <span className="text-xs text-ink-soft">{st.lead}</span>
                </div>
                <ul className="flex flex-col gap-3">
                  <AnimatePresence initial={false}>
                    {list.map((s) => (
                      <SongCard key={s.id} song={s} />
                    ))}
                  </AnimatePresence>
                </ul>
                {list.length === 0 && <p className="rounded-2xl bg-well px-4 py-6 text-center text-sm text-ink-soft">Nothing here yet.</p>}
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="tones-title">
        <SectionHead
          id="tones-title"
          title="Tone library"
          lead="Amp settings you'll want again"
          className="px-1"
          action={
            <ToneDialog
              trigger={
                <Button variant="soft" size="sm">
                  <Plus size={15} /> New tone
                </Button>
              }
            />
          }
        />
        {tones.length === 0 ? (
          <EmptyState title="No tones saved" hint="The next time a sound feels right, write it down here." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tones.map((t) => (
              <Card key={t.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="display truncate text-xl">{t.name}</h3>
                    <p className="truncate text-sm text-ink-soft">
                      {t.amp} · {t.pickup} pickup
                    </p>
                  </div>
                  <div className="-mr-2 -mt-1 flex">
                    <ToneDialog
                      tone={t}
                      trigger={
                        <button type="button" className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-faint hover:bg-well hover:text-ink" aria-label={`Edit ${t.name}`}>
                          <Pencil size={15} />
                        </button>
                      }
                    />
                    <button type="button" onClick={() => removeTone(t.id)} className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-faint hover:bg-well hover:text-ink" aria-label={`Remove ${t.name}`}>
                      <Trash size={15} />
                    </button>
                  </div>
                </div>
                <div className="mt-4 flex justify-between rounded-2xl bg-well px-3 py-3">
                  <Knob label="Drive" value={t.drive} />
                  <Knob label="Bass" value={t.bass} />
                  <Knob label="Mid" value={t.mid} />
                  <Knob label="Treble" value={t.treble} />
                </div>
                {t.fx && <p className="mt-3 text-sm"><span className="text-ink-soft">FX </span>{t.fx}</p>}
                {t.notes && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{t.notes}</p>}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
