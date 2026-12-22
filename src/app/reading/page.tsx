"use client";

import { format } from "date-fns";
import { BookOpen, Bookmark, Highlighter, NotebookPen, Plus, Trash } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { PAGE_FOCUS, PageHeader } from "@/components/page-header";
import { AreaTrackers } from "@/components/trackers/area-trackers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Chip } from "@/components/ui/pill";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SectionHead } from "@/components/ui/section";
import { WeekBars } from "@/components/week-bars";
import { fromKey, lastNDays } from "@/lib/dates";
import { useTodayStats } from "@/lib/hooks";
import { readingUnits, statsFor } from "@/lib/progress";
import { useRoomtone } from "@/lib/store";
import type { Book, BookStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const spineColor = (hue = 280) => `oklch(0.62 0.07 ${hue})`;

const BookForm = z.object({
  title: z.string().trim().min(1).max(120),
  author: z.string().trim().max(80),
  totalPages: z.coerce.number().int().min(0).max(5000),
});

function AddBookDialog({ status = "want", label = "Add a book" }: { status?: BookStatus; label?: string }) {
  const addBook = useRoomtone((s) => s.addBook);
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ title: "", author: "", totalPages: "", status });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="soft" size="sm">
          <Plus size={15} /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent title="Add a book" description="For the stack on the grass.">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = BookForm.safeParse(v);
            if (!parsed.success) return;
            addBook({
              title: parsed.data.title,
              author: parsed.data.author || undefined,
              totalPages: parsed.data.totalPages || undefined,
              currentPage: 0,
              status: v.status,
              hue: Math.round(Math.random() * 360),
            });
            setV({ title: "", author: "", totalPages: "", status });
            setOpen(false);
          }}
        >
          <Field label="Title">
            <Input autoFocus value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Author">
              <Input value={v.author} onChange={(e) => setV({ ...v, author: e.target.value })} placeholder="Optional" />
            </Field>
            <Field label="Pages">
              <Input inputMode="numeric" value={v.totalPages} onChange={(e) => setV({ ...v, totalPages: e.target.value.replace(/\D/g, "") })} placeholder="Optional" />
            </Field>
          </div>
          <Field label="Shelf">
            <Select value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as BookStatus })}>
              <option value="reading">Reading now</option>
              <option value="want">Want to read</option>
              <option value="finished">Finished</option>
            </Select>
          </Field>
          <Button type="submit" variant="solid" className="self-end" disabled={!v.title.trim()}>
            Add book
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReadingBook({ book }: { book: Book }) {
  const readPages = useRoomtone((s) => s.readPages);
  const finishBook = useRoomtone((s) => s.finishBook);
  const updateBook = useRoomtone((s) => s.updateBook);
  const [custom, setCustom] = useState("");
  const pct = book.totalPages ? book.currentPage / book.totalPages : 0;
  const done = !!book.totalPages && book.currentPage >= book.totalPages;
  return (
    <div className="flex flex-col gap-5 rounded-[24px] bg-card-strong p-5 shadow-[inset_0_1px_0_var(--card-edge)] sm:flex-row sm:items-center">
      <div
        className="relative grid h-36 w-24 shrink-0 place-items-center self-center rounded-r-xl rounded-l-sm px-2 text-center shadow-[6px_10px_20px_-12px_rgba(75,46,79,0.6)]"
        style={{ background: `linear-gradient(100deg, color-mix(in oklab, ${spineColor(book.hue)} 75%, black) 0 6%, ${spineColor(book.hue)} 6% 100%)` }}
        aria-hidden
      >
        <span className="display text-[0.8rem] leading-tight text-[#fff8ee]">{book.title}</span>
        <span className="absolute -top-1 right-4 h-8 w-2.5 bg-rose [clip-path:polygon(0_0,100%_0,100%_100%,50%_80%,0_100%)]" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="display text-2xl leading-tight">{book.title}</h3>
        {book.author && <p className="text-sm text-ink-soft">{book.author}</p>}
        <div className="mt-3 flex items-center gap-3 text-sm">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-well-strong" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${book.title} progress`}>
            <motion.div className="h-full w-full rounded-full bg-[var(--reading-chart)]" initial={false} animate={{ x: `${(Math.min(1, pct) - 1) * 100}%` }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
          </div>
          <span className="tabular text-ink-soft">
            p. {book.currentPage}
            {book.totalPages ? ` / ${book.totalPages}` : ""}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-soft">Read</span>
          {[5, 10, 20].map((n) => (
            <Button key={n} size="sm" variant="tint" tint={{ bg: "var(--reading-tint)", ink: "var(--reading-ink)" }} onClick={() => readPages(book.id, n)} disabled={done}>
              +{n}
            </Button>
          ))}
          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(custom);
              if (n > 0) readPages(book.id, n);
              setCustom("");
            }}
          >
            <Input value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="pages" aria-label={`Pages read in ${book.title}`} className="h-9 w-20 text-sm" />
            <Button type="submit" size="sm" variant="soft" disabled={!custom}>
              Add
            </Button>
          </form>
        </div>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant={done ? "solid" : "ghost"} onClick={() => finishBook(book.id)}>
            <BookOpen size={14} /> Finished it
          </Button>
          <Button size="sm" variant="ghost" onClick={() => updateBook(book.id, { status: "want" })}>
            Set aside
          </Button>
        </div>
      </div>
    </div>
  );
}

function Shelf({ books }: { books: Book[] }) {
  if (books.length === 0) return <EmptyState title="The shelf is waiting" hint="Finished books will stand here, spine out." />;
  return (
    <div>
      <div className="flex items-end gap-1.5 overflow-x-auto px-2 pb-0 pt-4 no-scrollbar" role="list" aria-label="Finished and current books">
        {books.map((b, i) => {
          const h = 120 + ((b.totalPages ?? 240) % 60) + (i % 3) * 8;
          const w = Math.max(26, Math.min(48, (b.totalPages ?? 240) / 9));
          return (
            <motion.div
              key={b.id}
              role="listitem"
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: i * 0.04, type: "spring", stiffness: 160, damping: 16 }}
              className="relative flex shrink-0 items-center justify-center rounded-t-[5px] shadow-[inset_-3px_0_0_rgba(0,0,0,0.1)]"
              style={{ height: h, width: w, background: spineColor(b.hue), opacity: b.status === "reading" ? 0.65 : 1 }}
              title={`${b.title}${b.status === "reading" ? " (reading now)" : ""}`}
            >
              <span className="display max-h-full truncate whitespace-nowrap text-[0.72rem] text-[#fff8ee] [writing-mode:vertical-rl] rotate-180">{b.title}</span>
              <span className="absolute inset-x-1 top-3 h-px bg-[#f3d9a4]/70" aria-hidden />
              <span className="absolute inset-x-1 bottom-4 h-px bg-[#f3d9a4]/70" aria-hidden />
              <span className="sr-only">{b.status === "reading" ? ", reading now" : ", finished"}</span>
            </motion.div>
          );
        })}
      </div>
      <div className="h-3 rounded-full bg-[#c79a72] shadow-[0_6px_12px_-6px_rgba(75,46,79,0.5)]" aria-hidden />
    </div>
  );
}

const NoteForm = z.object({ text: z.string().trim().min(1).max(600), page: z.coerce.number().int().min(0).optional() });

export default function ReadingPage() {
  const { stats, goals } = useTodayStats();
  const logs = useRoomtone((s) => s.logs);
  const books = useRoomtone((s) => s.books);
  const notes = useRoomtone((s) => s.bookNotes);
  const addNote = useRoomtone((s) => s.addBookNote);
  const removeNote = useRoomtone((s) => s.removeBookNote);
  const updateBook = useRoomtone((s) => s.updateBook);
  const removeBook = useRoomtone((s) => s.removeBook);

  const reading = books.filter((b) => b.status === "reading");
  const finished = books.filter((b) => b.status === "finished");
  const want = books.filter((b) => b.status === "want");
  const [noteBook, setNoteBook] = useState(reading[0]?.id ?? books[0]?.id ?? "");
  const [kind, setKind] = useState<"note" | "highlight">("note");
  const [text, setText] = useState("");
  const [page, setPage] = useState("");
  const [filter, setFilter] = useState<string>("all");

  const week = useMemo(() => {
    const days = lastNDays(7);
    return { days, values: days.map((d) => Math.round(readingUnits(statsFor(logs, d)))) };
  }, [logs]);
  const pagesToday = Math.round(readingUnits(stats));
  const shownNotes = filter === "all" ? notes : notes.filter((n) => n.bookId === filter);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reading" lead="A stack of books on the grass. Every page you read makes it glow a little." focus={PAGE_FOCUS.reading}>
        <div className="flex flex-wrap gap-2">
          <Chip>{pagesToday} pages today</Chip>
          <Chip>{finished.length} finished</Chip>
        </div>
      </PageHeader>

      <AreaTrackers area="reading" />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card tint="var(--reading-tint)" className="p-6 sm:p-7">
          <SectionHead title="Currently reading" lead="Log pages as you go" action={<AddBookDialog status="reading" label="Start a book" />} />
          {reading.length === 0 ? (
            <EmptyState title="No book open" hint="Pick one from your want-to-read shelf below, or add a new one." />
          ) : (
            <div className="flex flex-col gap-4">
              {reading.map((b) => (
                <ReadingBook key={b.id} book={b} />
              ))}
            </div>
          )}
        </Card>
        <Card className="flex flex-col p-6 sm:p-7">
          <SectionHead title="Pages today" lead={`Goal: ${goals.pages} pages`} />
          <div className="flex items-center gap-5">
            <ProgressRing value={pagesToday / goals.pages} color="var(--reading-chart)" size={112} stroke={8} label={`${pagesToday} of ${goals.pages} pages`}>
              <span className="display text-2xl tabular">{pagesToday}</span>
            </ProgressRing>
            <p className="text-sm leading-relaxed text-ink-soft">
              {pagesToday >= goals.pages ? "Goal met. Anything more is just for the joy of it." : `${goals.pages - pagesToday} more pages would round out the day. Or not. The book will wait.`}
            </p>
          </div>
          <div className="mt-6">
            <WeekBars days={week.days} values={week.values} color="var(--reading-chart)" goal={goals.pages} format={(v) => `${v} pages`} title="Pages per day" height={110} />
          </div>
        </Card>
      </div>

      <Card className="p-6 sm:p-7">
        <SectionHead title="Bookshelf" lead="What you've finished, with the current book leaning in" />
        <Shelf books={[...finished, ...reading]} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="p-6 sm:p-7">
          <SectionHead
            title="Notes and highlights"
            lead="Lines worth keeping"
            action={
              <Select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 w-44 text-sm" aria-label="Filter notes by book">
                <option value="all">All books</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </Select>
            }
          />
          {books.length > 0 && (
            <form
              className="mb-5 flex flex-col gap-3 rounded-[22px] bg-well p-4"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = NoteForm.safeParse({ text, page: page || undefined });
                if (!parsed.success || !noteBook) return;
                addNote({ bookId: noteBook, kind, text: parsed.data.text, page: parsed.data.page });
                setText("");
                setPage("");
              }}
            >
              <div className="flex flex-wrap gap-2">
                <div role="radiogroup" aria-label="Kind" className="inline-flex rounded-full bg-card-strong p-1">
                  {(["note", "highlight"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={kind === k}
                      onClick={() => setKind(k)}
                      className={cn("flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-semibold", kind === k ? "bg-reading-tint text-reading-ink" : "text-ink-soft")}
                    >
                      {k === "note" ? <NotebookPen size={14} /> : <Highlighter size={14} />}
                      {k === "note" ? "Note" : "Highlight"}
                    </button>
                  ))}
                </div>
                <Select value={noteBook} onChange={(e) => setNoteBook(e.target.value)} className="h-10 w-auto min-w-40 flex-1 text-sm" aria-label="Book">
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </Select>
                <Input value={page} onChange={(e) => setPage(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="page" aria-label="Page" className="h-10 w-20 text-sm" />
              </div>
              <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={kind === "note" ? "A thought it sparked" : "In your own words, the line that stayed"} className="min-h-20 bg-card-strong" />
              <Button type="submit" size="sm" variant="solid" className="self-end" disabled={!text.trim()}>
                Save {kind}
              </Button>
            </form>
          )}
          {shownNotes.length === 0 ? (
            <EmptyState title="No notes yet" hint="When a line stays with you, keep it here." />
          ) : (
            <ul className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {shownNotes.map((n) => {
                  const b = books.find((x) => x.id === n.bookId);
                  return (
                    <motion.li key={n.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="group flex gap-3 rounded-[20px] bg-card-strong p-4">
                      <span className="mt-0.5 text-reading-ink" aria-hidden>
                        {n.kind === "note" ? <NotebookPen size={17} /> : <Highlighter size={17} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={cn("leading-relaxed", n.kind === "highlight" && "display text-[1.08rem] italic")}>{n.text}</p>
                        <p className="mt-1 text-xs text-ink-soft">
                          {b?.title}
                          {n.page ? ` · p. ${n.page}` : ""} · {format(fromKey(n.date), "MMM d")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeNote(n.id)}
                        className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-faint opacity-60 hover:bg-well hover:text-ink group-hover:opacity-100"
                        aria-label="Delete note"
                      >
                        <Trash size={15} />
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </Card>
        <Card className="p-6 sm:p-7">
          <SectionHead title="Want to read" lead="No rush, no pile of guilt" action={<AddBookDialog />} />
          {want.length === 0 ? (
            <EmptyState title="Shelf is clear" hint="Add a book someone recommended." />
          ) : (
            <ul className="flex flex-col gap-2">
              {want.map((b) => (
                <li key={b.id} className="group flex items-center gap-3 rounded-[18px] p-2 hover:bg-well">
                  <span className="h-12 w-8 shrink-0 rounded-r-md rounded-l-sm" style={{ background: spineColor(b.hue) }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.title}</p>
                    {b.author && <p className="truncate text-xs text-ink-soft">{b.author}</p>}
                  </div>
                  <Button size="sm" variant="soft" onClick={() => updateBook(b.id, { status: "reading" })}>
                    <Bookmark size={14} /> Start
                  </Button>
                  <button
                    type="button"
                    onClick={() => removeBook(b.id)}
                    className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-ink-faint opacity-60 hover:bg-card hover:text-ink group-hover:opacity-100"
                    aria-label={`Remove ${b.title}`}
                  >
                    <Trash size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
