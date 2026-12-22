"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { CATEGORY_META, TASK_TYPE, TIMER_META, TYPE_CATEGORY, TYPE_LABEL } from "./categories";
import { dayKey } from "./dates";
import { HARMONY_BONUS, statsFor, xpFor } from "./progress";
import { buildSeed, emptyData, SCHEMA_VERSION } from "./seed";
import { chooseFromLibrary, coreRow, defaultTrackers, isCore, libraryTrackerId, templateById, trackerFromTemplate, type CoreId } from "./trackers/library";
import { TINTS } from "./trackers/meta";
import { byPosition, dayHarmony, effectForActivity, effectiveTrackers, entryXp, type TrackerCtx } from "./trackers/progress";
import {
  PersistedSchema,
  type ActivityLog,
  type ActivityType,
  type Area,
  type Book,
  type BookNote,
  type Category,
  type DailyCheckIn,
  type PersistedState,
  type PracticeKind,
  type SceneEffect,
  type Settings,
  type Song,
  type Task,
  type TonePreset,
  type Tracker,
  type TrackerEntry,
} from "./types";
import { uid } from "./utils";

export type Toast = {
  id: string;
  title: string;
  detail?: string;
  category?: Category;
  color?: string;
  harmony?: boolean;
  /** Takes back what the toast announces, for a mis-tap. */
  undo?: () => void;
};
/** The latest thing logged, for the meadow to answer. `harmony` marks the log that earned the day's bonus. */
export type SceneEvent = { id: string; area: Area; effect: SceneEffect; at: number; harmony?: boolean };

/** What the builder fills in; the store adds the rest. */
export type TrackerDraft = Omit<Tracker, "id" | "templateId" | "position" | "paused" | "archived" | "createdAt">;
type EntryInput = { value?: number; text?: string; date?: string };

type LogInput = { type: ActivityType; minutes?: number; value?: number; note?: string; date?: string };
/** `undo` replaces the toast's default undo (removing the log); null offers none. */
type LogOpts = { silent?: boolean; undo?: (() => void) | null };

type Actions = {
  logActivity: (input: LogInput, opts?: { silent?: boolean }) => ActivityLog;
  removeLog: (id: string) => void;

  addTask: (t: { title: string; category: Category; minutes: number; date?: string }) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;

  startTimer: (kind: PracticeKind, label?: string) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: (save: boolean) => number;

  addSong: (s: Omit<Song, "id">) => void;
  updateSong: (id: string, patch: Partial<Song>) => void;
  removeSong: (id: string) => void;

  addTone: (t: Omit<TonePreset, "id">) => void;
  updateTone: (id: string, patch: Partial<TonePreset>) => void;
  removeTone: (id: string) => void;

  addBook: (b: Omit<Book, "id">) => void;
  updateBook: (id: string, patch: Partial<Book>) => void;
  removeBook: (id: string) => void;
  readPages: (bookId: string, pages: number) => void;
  finishBook: (bookId: string) => void;
  addBookNote: (n: Omit<BookNote, "id" | "date">) => void;
  removeBookNote: (id: string) => void;

  addProject: (name: string, nextAction: string) => void;
  updateProject: (id: string, patch: Partial<PersistedState["projects"][number]>) => void;
  ship: (title: string, projectId?: string) => void;
  addLearning: (title: string) => void;
  toggleLearning: (id: string) => void;
  removeLearning: (id: string) => void;

  saveCheckIn: (patch: Partial<Omit<DailyCheckIn, "date">>, date?: string) => void;
  addJournal: (text: string, date?: string) => void;
  updateJournal: (id: string, text: string) => void;
  removeJournal: (id: string) => void;

  setIntention: (text: string, date?: string) => void;
  toggleSinging: (id: string, date?: string) => void;
  toggleShutdown: (id: string, date?: string) => void;

  addReminder: (text: string, when?: string) => void;
  toggleReminder: (id: string) => void;
  removeReminder: (id: string) => void;

  addTracker: (draft: TrackerDraft) => string;
  addFromTemplate: (templateId: string) => string;
  /** Keep exactly these library trackers (first-run picker). */
  chooseTrackers: (templateIds: string[]) => void;
  updateTracker: (id: string, patch: Partial<TrackerDraft>) => void;
  /** Archived trackers leave the list but keep their history and XP, and can be restored. */
  archiveTracker: (id: string) => void;
  /** Paused trackers stay in the list but leave Today and Harmony until resumed. */
  pauseTracker: (id: string, paused: boolean) => void;
  restoreTracker: (id: string) => void;
  /** Show or hide a tracker or core card on Today. */
  setOnDashboard: (id: string, on: boolean) => void;
  moveTracker: (id: string, by: -1 | 1) => void;
  logEntry: (trackerId: string, input: EntryInput) => TrackerEntry | null;
  removeEntry: (id: string) => void;
  /** Mark a check tracker done, or undo it. */
  toggleCheck: (trackerId: string, date?: string) => void;
  startTrackerTimer: (trackerId: string) => void;

  updateSettings: (patch: Partial<Settings>) => void;
  resetDemo: () => void;
  startFresh: (opts?: { keepName?: boolean }) => void;
  /** Swap in a whole set of data (from the server, or on sign-in), keeping this device's timer. */
  replaceData: (data: Omit<PersistedState, "timer" | "version">) => void;

  pushToast: (t: Omit<Toast, "id">) => void;
  dismissToast: (id: string) => void;
  /** Run a toast's undo and say so. */
  undoToast: (id: string) => void;
};

type Ephemeral = {
  toasts: Toast[];
  sceneEvent: SceneEvent | null;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
};

export type RoomtoneState = PersistedState & Actions & Ephemeral;

const seed = buildSeed();

export const useRoomtone = create<RoomtoneState>()(
  persist(
    (set, get) => {
      const toast = (t: Omit<Toast, "id">) => {
        const id = uid("toast");
        set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }));
        // Long enough to reach for Undo.
        setTimeout(() => get().dismissToast(id), t.undo ? 6500 : 3800);
      };

      const ctxOf = (s: RoomtoneState): TrackerCtx => ({ logs: s.logs, entries: s.trackerEntries, goals: s.settings.goals });

      const harmonyToast = () =>
        setTimeout(
          () =>
            toast({
              title: `Harmony bonus +${HARMONY_BONUS} XP`,
              detail: "Your day is in balance",
              harmony: true,
            }),
          500,
        );

      /** Trackers as stored, or the defaults written out the first time someone changes them. */
      const materialized = () => {
        const s = get();
        return s.trackers.length ? s.trackers : defaultTrackers(Date.now());
      };
      const nextPosition = (list: Tracker[]) => Math.max(-1, ...list.filter((t) => !isCore(t)).map((t) => t.position)) + 1;
      const patchTracker = (id: string, patch: Partial<Tracker>) =>
        set({ trackers: materialized().map((t) => (t.id === id ? { ...t, ...patch } : t)) });
      /** A tracker's running timer is saved, not thrown away, when it's paused or archived. */
      const saveTimerOf = (id: string) => {
        const timer = get().timer;
        if (timer?.kind === "tracker" && timer.trackerId === id) get().stopTimer(true);
      };

      const createLog = (input: LogInput, opts?: LogOpts): ActivityLog => {
        const date = input.date ?? dayKey();
        const state = get();
        const before = statsFor(state.logs, date);
        const xp = xpFor(input, before, state.settings.goals);
        const log: ActivityLog = {
          id: uid("log"),
          category: TYPE_CATEGORY[input.type],
          type: input.type,
          date,
          minutes: input.minutes,
          value: input.value,
          note: input.note,
          xp,
          createdAt: Date.now(),
        };
        const logs = [...state.logs, log];
        const ctx = ctxOf(state);
        const harmonyNow = !dayHarmony(ctx, state.trackers, date) && dayHarmony({ ...ctx, logs }, state.trackers, date);
        set({
          logs,
          sceneEvent: { id: log.id, ...effectForActivity(log.type, state.trackers), at: Date.now(), harmony: harmonyNow },
        });
        if (!opts?.silent) {
          const removeIt = () => set((s) => ({ logs: s.logs.filter((l) => l.id !== log.id) }));
          toast({
            title: xp > 0 ? `+${xp} XP` : "Noted",
            detail: TYPE_LABEL[input.type],
            category: log.category,
            undo: opts?.undo === null ? undefined : (opts?.undo ?? removeIt),
          });
        }
        if (harmonyNow) harmonyToast();
        return log;
      };

      const createEntry = (trackerId: string, input: EntryInput): TrackerEntry | null => {
        const state = get();
        const tracker = effectiveTrackers(state.trackers).find((t) => t.id === trackerId);
        if (!tracker) return null;
        const date = input.date ?? dayKey();
        const ctx = ctxOf(state);
        const text = input.text?.trim().slice(0, 500) || undefined;
        const entry: TrackerEntry = {
          id: uid("entry"),
          trackerId,
          date,
          value: input.value,
          text,
          xp: entryXp(tracker, ctx, { date, value: input.value, text }),
          createdAt: Date.now(),
        };
        const entries = [...state.trackerEntries, entry];
        const harmonyNow = !dayHarmony(ctx, state.trackers, date) && dayHarmony({ ...ctx, entries }, state.trackers, date);
        set({
          trackerEntries: entries,
          sceneEvent: { id: entry.id, area: tracker.area, effect: tracker.effect, at: Date.now(), harmony: harmonyNow },
        });
        toast({
          title: entry.xp > 0 ? `+${entry.xp} XP` : "Noted",
          detail: tracker.name,
          color: TINTS[tracker.tint].color,
          undo: () => set((s) => ({ trackerEntries: s.trackerEntries.filter((e) => e.id !== entry.id) })),
        });
        if (harmonyNow) harmonyToast();
        return entry;
      };

      return {
        ...seed,
        toasts: [],
        sceneEvent: null,
        commandOpen: false,
        setCommandOpen: (open) => set({ commandOpen: open }),

        logActivity: createLog,
        removeLog: (id) => set((s) => ({ logs: s.logs.filter((l) => l.id !== id) })),

        addTask: ({ title, category, minutes, date }) =>
          set((s) => ({
            tasks: [...s.tasks, { id: uid("task"), title, category, minutes, date: date ?? dayKey(), done: false }],
          })),
        toggleTask: (id) => {
          const task = get().tasks.find((t) => t.id === id);
          if (!task) return;
          if (task.done) {
            set((s) => ({
              tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: false, doneAt: undefined, logId: undefined } : t)),
              logs: task.logId ? s.logs.filter((l) => l.id !== task.logId) : s.logs,
            }));
            return;
          }
          const type = TASK_TYPE[task.category];
          const log = createLog(
            {
              type,
              minutes: type === "little" ? undefined : task.minutes,
              note: task.title,
            },
            { undo: () => get().tasks.find((t) => t.id === id)?.done && get().toggleTask(id) },
          );
          set((s) => ({
            tasks: s.tasks.map((t): Task =>
              t.id === id ? { ...t, done: true, doneAt: Date.now(), logId: log.id, date: dayKey() } : t,
            ),
          }));
        },
        removeTask: (id) => {
          const task = get().tasks.find((t) => t.id === id);
          set((s) => ({
            tasks: s.tasks.filter((t) => t.id !== id),
            logs: task?.logId ? s.logs.filter((l) => l.id !== task.logId) : s.logs,
          }));
        },

        startTimer: (kind, label) => set({ timer: { kind, startedAt: Date.now(), elapsed: 0, label } }),
        pauseTimer: () =>
          set((s) =>
            s.timer?.startedAt
              ? { timer: { ...s.timer, startedAt: null, elapsed: s.timer.elapsed + (Date.now() - s.timer.startedAt) } }
              : s,
          ),
        resumeTimer: () => set((s) => (s.timer && !s.timer.startedAt ? { timer: { ...s.timer, startedAt: Date.now() } } : s)),
        stopTimer: (save) => {
          const t = get().timer;
          if (!t) return 0;
          const ms = t.elapsed + (t.startedAt ? Date.now() - t.startedAt : 0);
          const minutes = Math.max(1, Math.round(ms / 60000));
          set({ timer: null });
          if (!save || ms < 20_000) return 0;
          if (t.kind === "tracker") {
            if (!t.trackerId || !createEntry(t.trackerId, { value: minutes })) return 0;
            return minutes;
          }
          createLog({ type: TIMER_META[t.kind].type, minutes, note: t.label });
          return minutes;
        },

        addSong: (song) => set((s) => ({ songs: [...s.songs, { ...song, id: uid("song") }] })),
        updateSong: (id, patch) => set((s) => ({ songs: s.songs.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        removeSong: (id) => set((s) => ({ songs: s.songs.filter((x) => x.id !== id) })),

        addTone: (tone) => set((s) => ({ tones: [...s.tones, { ...tone, id: uid("tone") }] })),
        updateTone: (id, patch) => set((s) => ({ tones: s.tones.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        removeTone: (id) => set((s) => ({ tones: s.tones.filter((x) => x.id !== id) })),

        addBook: (book) => set((s) => ({ books: [...s.books, { ...book, id: uid("book") }] })),
        updateBook: (id, patch) => set((s) => ({ books: s.books.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        removeBook: (id) =>
          set((s) => ({ books: s.books.filter((x) => x.id !== id), bookNotes: s.bookNotes.filter((n) => n.bookId !== id) })),
        readPages: (bookId, pages) => {
          if (pages <= 0) return;
          const book = get().books.find((b) => b.id === bookId);
          if (!book) return;
          const next = book.totalPages ? Math.min(book.totalPages, book.currentPage + pages) : book.currentPage + pages;
          set((s) => ({ books: s.books.map((b) => (b.id === bookId ? { ...b, currentPage: next, status: "reading" } : b)) }));
          const log = createLog(
            { type: "reading", value: pages, note: book.title },
            {
              undo: () =>
                set((s) => ({
                  logs: s.logs.filter((l) => l.id !== log.id),
                  books: s.books.map((b) => (b.id === bookId ? { ...b, currentPage: Math.max(0, b.currentPage - (next - book.currentPage)), status: b.status === "reading" ? book.status : b.status } : b)),
                })),
            },
          );
        },
        finishBook: (bookId) => {
          set((s) => ({
            books: s.books.map((b) =>
              b.id === bookId
                ? { ...b, status: "finished", finishedOn: dayKey(), currentPage: b.totalPages ?? b.currentPage }
                : b,
            ),
          }));
          toast({ title: "Book finished", detail: "Added to your shelf", category: "reading" });
        },
        addBookNote: (note) => set((s) => ({ bookNotes: [{ ...note, id: uid("note"), date: dayKey() }, ...s.bookNotes] })),
        removeBookNote: (id) => set((s) => ({ bookNotes: s.bookNotes.filter((n) => n.id !== id) })),

        addProject: (name, nextAction) =>
          set((s) => ({ projects: [...s.projects, { id: uid("proj"), name, nextAction, status: "active" }] })),
        updateProject: (id, patch) =>
          set((s) => ({ projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) })),
        ship: (title, projectId) => {
          const id = uid("ship");
          set((s) => ({ shipped: [{ id, title, projectId, date: dayKey() }, ...s.shipped] }));
          const log = createLog(
            { type: "ship", note: title },
            { undo: () => set((s) => ({ shipped: s.shipped.filter((x) => x.id !== id), logs: s.logs.filter((l) => l.id !== log.id) })) },
          );
        },
        addLearning: (title) => set((s) => ({ learning: [...s.learning, { id: uid("learn"), title, done: false }] })),
        toggleLearning: (id) =>
          set((s) => ({ learning: s.learning.map((l) => (l.id === id ? { ...l, done: !l.done } : l)) })),
        removeLearning: (id) => set((s) => ({ learning: s.learning.filter((l) => l.id !== id) })),

        saveCheckIn: (patch, date = dayKey()) => {
          const existing = get().checkIns.find((c) => c.date === date);
          const next: DailyCheckIn = {
            date,
            mood: patch.mood ?? existing?.mood ?? 3,
            energy: patch.energy ?? existing?.energy ?? 3,
            reflection: patch.reflection ?? existing?.reflection,
            gratitude: patch.gratitude ?? existing?.gratitude ?? [],
          };
          set((s) => ({ checkIns: [...s.checkIns.filter((c) => c.date !== date), next] }));
          const alreadyLogged = get().logs.some((l) => l.date === date && l.type === "mood");
          // The reflection itself is the record here, so there's nothing to undo.
          if (!alreadyLogged) createLog({ type: "mood", value: next.mood, date }, { undo: null });
        },
        addJournal: (text, date = dayKey()) =>
          set((s) => ({ journal: [{ id: uid("journal"), date, text, createdAt: Date.now() }, ...s.journal] })),
        updateJournal: (id, text) => set((s) => ({ journal: s.journal.map((j) => (j.id === id ? { ...j, text } : j)) })),
        removeJournal: (id) => set((s) => ({ journal: s.journal.filter((j) => j.id !== id) })),

        setIntention: (text, date = dayKey()) => set((s) => ({ intentions: { ...s.intentions, [date]: text } })),
        toggleSinging: (id, date = dayKey()) =>
          set((s) => {
            const cur = s.singingDone[date] ?? [];
            return { singingDone: { ...s.singingDone, [date]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
          }),
        toggleShutdown: (id, date = dayKey()) =>
          set((s) => {
            const cur = s.shutdownDone[date] ?? [];
            return { shutdownDone: { ...s.shutdownDone, [date]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
          }),

        addReminder: (text, when) =>
          set((s) => ({ reminders: [...s.reminders, { id: uid("rem"), text, when, enabled: true }] })),
        toggleReminder: (id) =>
          set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)) })),
        removeReminder: (id) => set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) })),

        addTracker: (draft) => {
          const list = materialized();
          const tracker: Tracker = { ...draft, id: uid("trk"), position: nextPosition(list), paused: false, archived: false, createdAt: Date.now() };
          set({ trackers: [...list, tracker] });
          return tracker.id;
        },
        addFromTemplate: (templateId) => {
          const tpl = templateById(templateId);
          const list = materialized();
          const id = libraryTrackerId(templateId);
          if (!tpl) return id;
          const existing = list.find((t) => t.id === id);
          if (existing) {
            set({ trackers: list.map((t) => (t.id === id ? { ...t, archived: false, paused: false, onDashboard: true, position: nextPosition(list) } : t)) });
          } else {
            set({ trackers: [...list, trackerFromTemplate(tpl, nextPosition(list))] });
          }
          return id;
        },
        chooseTrackers: (templateIds) => set({ trackers: chooseFromLibrary(get().trackers, templateIds) }),
        updateTracker: (id, patch) => patchTracker(id, patch),
        archiveTracker: (id) => {
          const t = materialized().find((x) => x.id === id);
          if (!t || isCore(t)) return;
          saveTimerOf(id);
          patchTracker(id, { archived: true });
          toast({ title: "Archived", detail: `${t.name} · history kept`, color: TINTS[t.tint].color, undo: () => patchTracker(id, { archived: false }) });
        },
        pauseTracker: (id, paused) => {
          const t = materialized().find((x) => x.id === id);
          if (!t || isCore(t) || t.paused === paused) return;
          if (paused) saveTimerOf(id);
          patchTracker(id, { paused });
          toast({
            title: paused ? "Paused" : "Resumed",
            detail: paused ? `${t.name} · off Today for now` : t.name,
            color: TINTS[t.tint].color,
            undo: () => patchTracker(id, { paused: !paused }),
          });
        },
        restoreTracker: (id) => patchTracker(id, { archived: false, paused: false, position: nextPosition(materialized()) }),
        setOnDashboard: (id, on) => {
          const list = materialized();
          if (id.startsWith("core-") && !list.some((t) => t.id === id)) {
            set({ trackers: [...list, coreRow(id as CoreId, on, 0)] });
            return;
          }
          set({ trackers: list.map((t) => (t.id === id ? { ...t, onDashboard: on } : t)) });
        },
        moveTracker: (id, by) => {
          const list = materialized();
          const order = list.filter((t) => !t.archived && !isCore(t)).sort(byPosition);
          const i = order.findIndex((t) => t.id === id);
          const j = i + by;
          if (i < 0 || j < 0 || j >= order.length) return;
          [order[i], order[j]] = [order[j], order[i]];
          const position = new Map(order.map((t, k) => [t.id, k]));
          set({ trackers: list.map((t) => (position.has(t.id) && t.position !== position.get(t.id) ? { ...t, position: position.get(t.id)! } : t)) });
        },
        logEntry: createEntry,
        removeEntry: (id) => set((s) => ({ trackerEntries: s.trackerEntries.filter((e) => e.id !== id) })),
        toggleCheck: (trackerId, date = dayKey()) => {
          const done = get().trackerEntries.find((e) => e.trackerId === trackerId && e.date === date);
          if (done) set((s) => ({ trackerEntries: s.trackerEntries.filter((e) => e.id !== done.id) }));
          else createEntry(trackerId, { value: 1, date });
        },
        startTrackerTimer: (trackerId) => {
          const tracker = effectiveTrackers(get().trackers).find((t) => t.id === trackerId);
          if (!tracker) return;
          set({ timer: { kind: "tracker", trackerId, startedAt: Date.now(), elapsed: 0, label: tracker.name } });
        },

        updateSettings: (patch) =>
          set((s) => ({
            settings: { ...s.settings, ...patch, goals: { ...s.settings.goals, ...(patch.goals ?? {}) } },
          })),
        resetDemo: () => set({ ...buildSeed(), settings: { ...buildSeed().settings, theme: get().settings.theme } }),
        startFresh: (opts) => {
          const blank = emptyData();
          const name = opts?.keepName ? get().settings.name : blank.settings.name;
          set({ ...blank, settings: { ...blank.settings, name, theme: get().settings.theme } });
        },
        replaceData: (data) => set({ ...data, version: SCHEMA_VERSION }),

        pushToast: toast,
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        undoToast: (id) => {
          const t = get().toasts.find((x) => x.id === id);
          if (!t?.undo) return;
          t.undo();
          get().dismissToast(id);
          toast({ title: "Undone", detail: t.detail, category: t.category, color: t.color });
        },
      };
    },
    {
      name: "roomtone",
      version: SCHEMA_VERSION,
      // Never touch storage while prerendering on the server.
      storage: createJSONStorage(() => (typeof window !== "undefined" ? window.localStorage : (undefined as unknown as Storage))),
      skipHydration: true,
      partialize: (s): PersistedState => ({
        version: s.version,
        settings: s.settings,
        logs: s.logs,
        tasks: s.tasks,
        songs: s.songs,
        tones: s.tones,
        books: s.books,
        bookNotes: s.bookNotes,
        projects: s.projects,
        shipped: s.shipped,
        learning: s.learning,
        checkIns: s.checkIns,
        journal: s.journal,
        reminders: s.reminders,
        intentions: s.intentions,
        singingDone: s.singingDone,
        shutdownDone: s.shutdownDone,
        trackers: s.trackers,
        trackerEntries: s.trackerEntries,
        timer: s.timer,
      }),
      // Validate what comes back from localStorage; anything malformed falls back to the seed.
      merge: (persisted, current) => {
        const parsed = PersistedSchema.safeParse(persisted);
        if (!parsed.success) return current;
        return { ...current, ...parsed.data };
      },
    },
  ),
);

export const categoryLabel = (c: Category) => CATEGORY_META[c].label;
