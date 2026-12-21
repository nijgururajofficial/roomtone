"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus, Trash } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "@/components/ui/check";
import { Input, Select } from "@/components/ui/field";
import { CategoryPill } from "@/components/ui/pill";
import { CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { useRoomtone } from "@/lib/store";
import { CategorySchema, type Category, type Task } from "@/lib/types";

const NewTask = z.object({
  title: z.string().trim().min(1).max(100),
  category: CategorySchema,
  minutes: z.coerce.number().int().min(5).max(240),
});

export function TaskRow({ task, removable, note }: { task: Task; removable?: boolean; note?: string }) {
  const toggle = useRoomtone((s) => s.toggleTask);
  const remove = useRoomtone((s) => s.removeTask);
  const m = CATEGORY_META[task.category];
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="group flex items-center gap-2 border-b border-dashed border-line py-1.5 last:border-b-0"
    >
      <CheckCircle checked={task.done} onToggle={() => toggle(task.id)} label={`${task.done ? "Undo" : "Complete"} ${task.title}`} color={m.color} className="-ml-2" />
      <span className="min-w-0 flex-1">
        {/* Done: the title softens and a line draws through it, left to right. */}
        <span className="relative inline-block max-w-full align-middle">
          <motion.span
            className="block truncate text-[0.95rem]"
            initial={false}
            animate={{ opacity: task.done ? 0.5 : 1 }}
            transition={{ duration: 0.3, delay: task.done ? 0.2 : 0 }}
          >
            {task.title}
          </motion.span>
          <motion.span
            aria-hidden
            className="absolute inset-x-0 top-1/2 h-px origin-left rounded-full bg-ink-faint"
            initial={false}
            animate={{ scaleX: task.done ? 1 : 0, opacity: task.done ? 0.8 : 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: task.done ? 0.18 : 0 }}
          />
        </span>
        {note && <span className="block text-xs text-ink-faint">{note}</span>}
      </span>
      <CategoryPill category={task.category}>
        {m.label} · {task.minutes}m
      </CategoryPill>
      {removable && (
        <button
          type="button"
          onClick={() => remove(task.id)}
          className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ink-faint opacity-60 transition hover:bg-well hover:text-ink group-hover:opacity-100"
          aria-label={`Remove ${task.title}`}
        >
          <Trash size={15} />
        </button>
      )}
    </motion.li>
  );
}

export function AddTaskForm({ defaultCategory = "life", date, onAdded }: { defaultCategory?: Category; date?: string; onAdded?: () => void }) {
  const addTask = useRoomtone((s) => s.addTask);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>(defaultCategory);
  const [minutes, setMinutes] = useState("15");
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = NewTask.safeParse({ title, category, minutes });
        if (!parsed.success) return;
        addTask({ ...parsed.data, date });
        setTitle("");
        onAdded?.();
      }}
    >
      <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Something small and kind" aria-label="Task" className="min-w-0 flex-[1_1_14rem]" />
      <div className="ml-auto flex gap-2">
        <Select value={category} onChange={(e) => setCategory(e.target.value as Category)} aria-label="Area" className="w-32">
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].label}
            </option>
          ))}
        </Select>
        <Select value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-label="Minutes" className="w-24">
          {[5, 10, 15, 20, 25, 30, 40, 60, 90].map((n) => (
            <option key={n} value={n}>
              {n}m
            </option>
          ))}
        </Select>
        <Button type="submit" variant="solid" size="icon" aria-label="Add task" disabled={!title.trim()}>
          <Plus size={18} />
        </Button>
      </div>
    </form>
  );
}

export function AddTaskToggle({ date }: { date?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <AnimatePresence mode="wait" initial={false}>
      {open ? (
        <motion.div key="form" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          <AddTaskForm date={date} />
          <button type="button" onClick={() => setOpen(false)} className="mt-2 cursor-pointer text-xs font-semibold text-ink-soft hover:text-ink">
            Done adding
          </button>
        </motion.div>
      ) : (
        <motion.button
          key="btn"
          type="button"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(true)}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl text-[0.95rem] font-medium text-ink transition-colors hover:bg-well"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full border-[1.5px] border-ink-soft/50">
            <Plus size={15} />
          </span>
          Add a gentle task
        </motion.button>
      )}
    </AnimatePresence>
  );
}
