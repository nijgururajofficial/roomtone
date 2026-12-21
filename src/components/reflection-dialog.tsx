"use client";

import { useState, type ReactNode } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useToday } from "@/lib/hooks";
import { useRoomtone } from "@/lib/store";
import type { Mood } from "@/lib/types";
import { MoodPicker } from "./mood";

const ReflectionForm = z.object({
  mood: z.number().int().min(1).max(5),
  energy: z.number().min(1).max(5),
  reflection: z.string().trim().max(2000),
  gratitude: z.array(z.string().trim().max(140)),
});

const ENERGY = ["Running on empty", "Low", "Steady", "Bright", "Buzzing"];

function ReflectionBody({ onDone }: { onDone: () => void }) {
  const today = useToday();
  const existing = useRoomtone((s) => s.checkIns.find((c) => c.date === today));
  const save = useRoomtone((s) => s.saveCheckIn);
  const [mood, setMood] = useState<Mood | undefined>(existing?.mood);
  const [energy, setEnergy] = useState(existing?.energy ?? 3);
  const [reflection, setReflection] = useState(existing?.reflection ?? "");
  const [good, setGood] = useState<string[]>(() => {
    const g = existing?.gratitude ?? [];
    return [g[0] ?? "", g[1] ?? "", g[2] ?? ""];
  });
  const [error, setError] = useState("");

  const submit = () => {
    if (!mood) {
      setError("Pick how today felt to save it.");
      return;
    }
    const parsed = ReflectionForm.safeParse({ mood, energy, reflection, gratitude: good.filter((g) => g.trim()) });
    if (!parsed.success) {
      setError("Keep each good thing under 140 characters.");
      return;
    }
    save({ ...parsed.data, mood: parsed.data.mood as Mood, reflection: parsed.data.reflection || undefined });
    onDone();
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div>
        <span className="mb-2 block text-[0.82rem] font-semibold text-ink-soft">How did today feel?</span>
        <MoodPicker
          value={mood}
          onChange={(m) => {
            setMood(m);
            setError("");
          }}
        />
      </div>
      <Field label={`Energy: ${ENERGY[energy - 1]}`}>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={energy}
          onChange={(e) => setEnergy(Number(e.target.value))}
          className="rt-range mt-2 w-full"
          style={{ ["--thumb" as string]: "var(--peach)" }}
          aria-valuetext={ENERGY[energy - 1]}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-[0.82rem] font-semibold text-ink-soft">Three good things</legend>
        <div className="flex flex-col gap-2">
          {good.map((g, i) => (
            <Input
              key={i}
              value={g}
              onChange={(e) => setGood((cur) => cur.map((c, j) => (j === i ? e.target.value : c)))}
              placeholder={["Something small that went well", "Someone or something you noticed", "A moment you'd keep"][i]}
              aria-label={`Good thing ${i + 1}`}
            />
          ))}
        </div>
      </fieldset>
      <Field label="Anything else on your mind?">
        <Textarea value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="A sentence is plenty." />
      </Field>
      {error && (
        <p role="alert" className="text-sm font-medium text-life-ink">
          {error}
        </p>
      )}
      <Button type="submit" variant="solid" className="self-end">
        Save reflection
      </Button>
    </form>
  );
}

export function ReflectionDialog({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent title="Evening reflection" description="Two minutes, then rest. Nothing here is graded.">
        {open && <ReflectionBody onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
