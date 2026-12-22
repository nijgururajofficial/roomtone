"use client";

import { AnimatePresence, motion } from "motion/react";
import { Sparkles, Undo2 } from "lucide-react";
import { CATEGORY_META } from "@/lib/categories";
import { useRoomtone } from "@/lib/store";

export function Toaster() {
  const toasts = useRoomtone((s) => s.toasts);
  const dismiss = useRoomtone((s) => s.dismissToast);
  const undo = useRoomtone((s) => s.undoToast);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-28 z-[70] flex flex-col items-center gap-2 px-4 rail:inset-x-auto rail:bottom-8 rail:right-8 rail:items-end"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const color = t.color ?? (t.category ? CATEGORY_META[t.category].color : "var(--lavender)");
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              className="card pointer-events-auto flex items-center gap-1 bg-card-strong py-1.5 pl-1.5 pr-1.5"
            >
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label={`${t.title}${t.detail ? `, ${t.detail}` : ""}. Dismiss`}
                className="flex cursor-pointer items-center gap-3 rounded-[20px] py-1.5 pl-1.5 pr-3 text-left"
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                  style={{
                    background: t.harmony
                      ? "conic-gradient(from 90deg, var(--peach), var(--lavender), var(--sage), var(--rose), var(--peach))"
                      : color,
                  }}
                  aria-hidden
                >
                  <Sparkles size={16} color="#4b2e4f" />
                </span>
                <span>
                  <span className="display block text-lg leading-tight">{t.title}</span>
                  {t.detail && <span className="block text-xs text-ink-soft">{t.detail}</span>}
                </span>
              </button>
              {t.undo && (
                <button
                  type="button"
                  onClick={() => undo(t.id)}
                  aria-label={`Undo ${t.detail ?? "that"}`}
                  className="flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-well px-3.5 text-sm font-semibold transition-colors hover:bg-well-strong"
                >
                  <Undo2 size={15} aria-hidden /> Undo
                </button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
