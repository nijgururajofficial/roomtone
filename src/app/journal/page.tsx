"use client";

import { format } from "date-fns";
import { Check, Heart, Pencil, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { MoodFace, MOODS } from "@/components/mood";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { ReflectionDialog } from "@/components/reflection-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/field";
import { SectionHead } from "@/components/ui/section";
import { fromKey, lastNDays } from "@/lib/dates";
import { useToday } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import type { JournalEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

const EntryText = z.string().trim().min(1).max(4000);

function Entry({ entry }: { entry: JournalEntry }) {
  const update = useRoomtone((s) => s.updateJournal);
  const remove = useRoomtone((s) => s.removeJournal);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(entry.text);
  const [title, ...rest] = entry.text.split("\n");
  const isReview = title === "Weekly review";
  return (
    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="group relative rounded-[20px] bg-card-strong p-4 pr-24">
      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = EntryText.safeParse(draft);
            if (!parsed.success) return;
            update(entry.id, parsed.data);
            setEditing(false);
          }}
        >
          <Textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Edit entry" />
          <Button type="submit" size="sm" variant="solid" className="self-end">
            <Check size={14} /> Save
          </Button>
        </form>
      ) : isReview ? (
        <div>
          <p className="display text-lg">Weekly review</p>
          {rest.map((line, i) => (
            <p key={i} className="mt-1 text-[0.95rem] leading-relaxed">
              {line}
            </p>
          ))}
        </div>
      ) : (
        <p className="whitespace-pre-line text-[0.98rem] leading-relaxed">{entry.text}</p>
      )}
      {!editing && (
        <div className="absolute right-2 top-2 flex opacity-60 transition-opacity group-hover:opacity-100">
          <button type="button" onClick={() => setEditing(true)} className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-faint hover:bg-well hover:text-ink" aria-label="Edit entry">
            <Pencil size={15} />
          </button>
          <button type="button" onClick={() => remove(entry.id)} className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-faint hover:bg-well hover:text-ink" aria-label="Delete entry">
            <Trash size={15} />
          </button>
        </div>
      )}
    </motion.div>
  );
}

export default function JournalPage() {
  const today = useToday();
  const journal = useRoomtone((s) => s.journal);
  const checkIns = useRoomtone((s) => s.checkIns);
  const addJournal = useRoomtone((s) => s.addJournal);
  const [text, setText] = useState("");
  const todayCheckIn = checkIns.find((c) => c.date === today);

  const history = useMemo(() => {
    const days = lastNDays(14);
    return days.map((d) => ({ date: d, mood: checkIns.find((c) => c.date === d)?.mood }));
  }, [checkIns]);

  const days = useMemo(() => {
    const keys = new Set([...journal.map((j) => j.date), ...checkIns.map((c) => c.date)]);
    return [...keys]
      .sort((a, b) => (a < b ? 1 : -1))
      .map((date) => ({
        date,
        entries: journal.filter((j) => j.date === date).sort((a, b) => b.createdAt - a.createdAt),
        checkIn: checkIns.find((c) => c.date === date),
      }));
  }, [journal, checkIns]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Journal" lead="A few honest lines by the water. Nothing here is graded." focus={PAGE_FOCUS.journal} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card tint="var(--life-tint)" className="p-6 sm:p-7">
          <SectionHead title="Tonight" lead={format(fromKey(today), "EEEE, MMMM d")} />
          {todayCheckIn ? (
            <div>
              <div className="flex items-center gap-3">
                <MoodFace mood={todayCheckIn.mood} size={40} />
                <div>
                  <p className="display text-xl">{MOODS[todayCheckIn.mood - 1].label}</p>
                  <p className="text-sm text-ink-soft">Energy {todayCheckIn.energy} of 5</p>
                </div>
              </div>
              {todayCheckIn.gratitude.length > 0 && (
                <ul className="mt-4 flex flex-col gap-1.5">
                  {todayCheckIn.gratitude.map((g, i) => (
                    <li key={i} className="flex items-start gap-2 text-[0.95rem]">
                      <Heart size={14} className="mt-1 shrink-0 text-life-ink" aria-hidden /> {g}
                    </li>
                  ))}
                </ul>
              )}
              {todayCheckIn.reflection && <p className="display mt-4 text-lg italic leading-relaxed">{todayCheckIn.reflection}</p>}
              <ReflectionDialog>
                <Button variant="soft" size="sm" className="mt-5">
                  Edit reflection
                </Button>
              </ReflectionDialog>
            </div>
          ) : (
            <div>
              <p className="text-[0.98rem] leading-relaxed text-ink-soft">How did today feel, what were three good things, and is anything still on your mind? Two minutes is plenty.</p>
              <ReflectionDialog>
                <Button variant="solid" className="mt-5">
                  Start evening reflection
                </Button>
              </ReflectionDialog>
            </div>
          )}
        </Card>
        <Card className="p-6 sm:p-7">
          <SectionHead title="A note" lead="Anything at all, kept for today" />
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = EntryText.safeParse(text);
              if (!parsed.success) return;
              addJournal(parsed.data);
              setText("");
            }}
          >
            <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="The chord change finally clicked…" className="min-h-36" aria-label="Journal note" />
            <Button type="submit" variant="solid" className="self-end" disabled={!text.trim()}>
              Save note
            </Button>
          </form>
        </Card>
      </div>

      <Card className="p-6 sm:p-7">
        <SectionHead title="Mood, two weeks" lead="Each face is one evening's check-in" />
        <div className="grid grid-cols-7 gap-y-4 sm:grid-cols-14" role="list" aria-label="Mood over the last 14 days">
          {history.map((h) => (
            <div key={h.date} role="listitem" className="flex flex-col items-center gap-1.5" aria-label={`${format(fromKey(h.date), "EEEE, MMM d")}: ${h.mood ? MOODS[h.mood - 1].label : "no check-in"}`}>
              {h.mood ? (
                <span title={MOODS[h.mood - 1].label}>
                  <MoodFace mood={h.mood} size={30} />
                </span>
              ) : (
                <span className="grid h-[30px] w-[30px] place-items-center" aria-hidden>
                  <span className="h-2 w-2 rounded-full bg-well-strong" />
                </span>
              )}
              <span className={cn("text-[0.68rem] text-ink-soft", h.date === today && "font-semibold text-ink")} aria-hidden>
                {h.date === today ? "Today" : format(fromKey(h.date), "EEEEE d")}
              </span>
            </div>
          ))}
        </div>
      </Card>

      <section aria-labelledby="days-title">
        <SectionHead id="days-title" title="By day" lead="Newest first" className="px-1" />
        {days.length === 0 ? (
          <EmptyState title="Nothing written yet" hint="Your first evening reflection will appear here." />
        ) : (
          <div className="flex flex-col gap-4">
            {days.map((d) => (
              <Card key={d.date} className="p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="display text-xl">{d.date === today ? "Today" : format(fromKey(d.date), "EEEE, MMMM d")}</h3>
                  {d.checkIn && (
                    <span className="flex items-center gap-2 text-sm text-ink-soft">
                      <MoodFace mood={d.checkIn.mood} size={22} />
                      {MOODS[d.checkIn.mood - 1].label}
                    </span>
                  )}
                </div>
                {d.checkIn?.reflection && <p className="display mb-3 text-[1.05rem] italic leading-relaxed">{d.checkIn.reflection}</p>}
                {d.checkIn && d.checkIn.gratitude.length > 0 && (
                  <ul className="mb-3 flex flex-wrap gap-2">
                    {d.checkIn.gratitude.map((g, i) => (
                      <li key={i} className="flex items-center gap-1.5 rounded-full bg-life-tint px-3 py-1 text-sm text-life-ink">
                        <Heart size={12} aria-hidden /> {g}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {d.entries.map((e) => (
                      <Entry key={e.id} entry={e} />
                    ))}
                  </AnimatePresence>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
