/**
 * How each part of the local store maps to a Postgres table, and back.
 * Rows coming from the server are validated with the same Zod schemas the
 * store uses, so a malformed row is skipped instead of breaking the app.
 */
import type { z } from "zod";
import {
  ActivityLogSchema,
  BookNoteSchema,
  BookSchema,
  DailyCheckInSchema,
  GoalsSchema,
  JournalEntrySchema,
  LearningItemSchema,
  ProjectSchema,
  ReminderSchema,
  ScenePrefSchema,
  ShippedSchema,
  SongSchema,
  TaskSchema,
  ThemePrefSchema,
  TonePresetSchema,
  TrackerEntrySchema,
  TrackerSchema,
  type PersistedState,
  type Settings,
} from "../types";

export type Row = Record<string, unknown>;

export type CollectionKey =
  | "logs"
  | "tasks"
  | "songs"
  | "tones"
  | "books"
  | "bookNotes"
  | "projects"
  | "shipped"
  | "learning"
  | "checkIns"
  | "journal"
  | "reminders"
  | "trackers"
  | "trackerEntries";

export type TableName =
  | "activity_logs"
  | "tasks"
  | "songs"
  | "tone_presets"
  | "books"
  | "book_notes"
  | "projects"
  | "shipped"
  | "learning_items"
  | "daily_check_ins"
  | "journal_entries"
  | "reminders"
  | "trackers"
  | "tracker_entries"
  | "day_notes";

type Item<K extends CollectionKey> = PersistedState[K][number];

export type CollectionDef<K extends CollectionKey = CollectionKey> = {
  key: K;
  table: TableName;
  /** The column that identifies a row within one person's data. */
  keyColumn: "id" | "date";
  keyOf: (item: Item<K>) => string;
  toRow: (item: Item<K>) => Row;
  fromRow: (row: Row) => Item<K> | null;
  /**
   * Added by a later migration. A project that hasn't run it yet still syncs
   * everything else; these changes wait on the device until the table exists.
   */
  optional?: boolean;
};

/* ------------------------------------------------------------------ */
/* Small conversions                                                    */
/* ------------------------------------------------------------------ */

const nn = <T,>(v: T | undefined) => (v === undefined ? null : v);
const int = (v: number | undefined) => (v === undefined ? null : Math.round(v));
const iso = (ms: number | undefined) => (ms === undefined ? null : new Date(ms).toISOString());
const ms = (v: unknown) => (typeof v === "string" ? Date.parse(v) : undefined);

/** Drop null and undefined so Zod's optional fields see `undefined`. */
function clean(obj: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(obj)) if (v !== null && v !== undefined) out[k] = v;
  return out;
}

function parse<S extends z.ZodType>(schema: S, obj: Row): z.infer<S> | null {
  const res = schema.safeParse(clean(obj));
  if (!res.success) {
    if (process.env.NODE_ENV !== "test") console.warn("[roomtone sync] skipped a malformed row", obj, res.error.issues);
    return null;
  }
  return res.data;
}

/** Any one collection's definition. */
export type AnyCollectionDef = { [K in CollectionKey]: CollectionDef<K> }[CollectionKey];

function def<K extends CollectionKey>(d: CollectionDef<K>): CollectionDef<K> {
  return d;
}

/* ------------------------------------------------------------------ */
/* Collections                                                          */
/* ------------------------------------------------------------------ */

export const COLLECTIONS = [
  def({
    key: "logs",
    table: "activity_logs",
    keyColumn: "id",
    keyOf: (l) => l.id,
    toRow: (l) => ({
      id: l.id,
      category: l.category,
      type: l.type,
      date: l.date,
      minutes: nn(l.minutes),
      value: nn(l.value),
      note: nn(l.note),
      xp: Math.round(l.xp),
      created_at: iso(l.createdAt),
    }),
    fromRow: (r) =>
      parse(ActivityLogSchema, {
        id: r.id,
        category: r.category,
        type: r.type,
        date: r.date,
        minutes: r.minutes,
        value: r.value,
        note: r.note,
        xp: r.xp,
        createdAt: ms(r.created_at),
      }),
  }),
  def({
    key: "tasks",
    table: "tasks",
    keyColumn: "id",
    keyOf: (t) => t.id,
    toRow: (t) => ({
      id: t.id,
      title: t.title,
      category: t.category,
      minutes: t.minutes,
      date: t.date,
      done: t.done,
      done_at: iso(t.doneAt),
      log_id: nn(t.logId),
    }),
    fromRow: (r) =>
      parse(TaskSchema, {
        id: r.id,
        title: r.title,
        category: r.category,
        minutes: r.minutes,
        date: r.date,
        done: r.done,
        doneAt: ms(r.done_at),
        logId: r.log_id,
      }),
  }),
  def({
    key: "songs",
    table: "songs",
    keyColumn: "id",
    keyOf: (s) => s.id,
    toRow: (s) => ({
      id: s.id,
      title: s.title,
      artist: nn(s.artist),
      status: s.status,
      progress: s.progress,
      tone_notes: nn(s.toneNotes),
    }),
    fromRow: (r) =>
      parse(SongSchema, {
        id: r.id,
        title: r.title,
        artist: r.artist,
        status: r.status,
        progress: r.progress,
        toneNotes: r.tone_notes,
      }),
  }),
  def({
    key: "tones",
    table: "tone_presets",
    keyColumn: "id",
    keyOf: (t) => t.id,
    toRow: (t) => ({
      id: t.id,
      name: t.name,
      amp: t.amp,
      drive: t.drive,
      bass: t.bass,
      mid: t.mid,
      treble: t.treble,
      fx: t.fx,
      pickup: t.pickup,
      notes: nn(t.notes),
    }),
    fromRow: (r) =>
      parse(TonePresetSchema, {
        id: r.id,
        name: r.name,
        amp: r.amp,
        drive: r.drive,
        bass: r.bass,
        mid: r.mid,
        treble: r.treble,
        fx: r.fx,
        pickup: r.pickup,
        notes: r.notes,
      }),
  }),
  def({
    key: "books",
    table: "books",
    keyColumn: "id",
    keyOf: (b) => b.id,
    toRow: (b) => ({
      id: b.id,
      title: b.title,
      author: nn(b.author),
      total_pages: int(b.totalPages),
      current_page: Math.round(b.currentPage),
      status: b.status,
      finished_on: nn(b.finishedOn),
      hue: int(b.hue),
    }),
    fromRow: (r) =>
      parse(BookSchema, {
        id: r.id,
        title: r.title,
        author: r.author,
        totalPages: r.total_pages,
        currentPage: r.current_page,
        status: r.status,
        finishedOn: r.finished_on,
        hue: r.hue,
      }),
  }),
  def({
    key: "bookNotes",
    table: "book_notes",
    keyColumn: "id",
    keyOf: (n) => n.id,
    toRow: (n) => ({
      id: n.id,
      book_id: n.bookId,
      kind: n.kind,
      text: n.text,
      page: int(n.page),
      date: n.date,
    }),
    fromRow: (r) =>
      parse(BookNoteSchema, { id: r.id, bookId: r.book_id, kind: r.kind, text: r.text, page: r.page, date: r.date }),
  }),
  def({
    key: "projects",
    table: "projects",
    keyColumn: "id",
    keyOf: (p) => p.id,
    toRow: (p) => ({ id: p.id, name: p.name, next_action: p.nextAction, status: p.status }),
    fromRow: (r) => parse(ProjectSchema, { id: r.id, name: r.name, nextAction: r.next_action, status: r.status }),
  }),
  def({
    key: "shipped",
    table: "shipped",
    keyColumn: "id",
    keyOf: (s) => s.id,
    toRow: (s) => ({ id: s.id, project_id: nn(s.projectId), title: s.title, date: s.date }),
    fromRow: (r) => parse(ShippedSchema, { id: r.id, projectId: r.project_id, title: r.title, date: r.date }),
  }),
  def({
    key: "learning",
    table: "learning_items",
    keyColumn: "id",
    keyOf: (l) => l.id,
    toRow: (l) => ({ id: l.id, title: l.title, done: l.done }),
    fromRow: (r) => parse(LearningItemSchema, { id: r.id, title: r.title, done: r.done }),
  }),
  def({
    key: "checkIns",
    table: "daily_check_ins",
    keyColumn: "date",
    keyOf: (c) => c.date,
    toRow: (c) => ({
      date: c.date,
      mood: c.mood,
      energy: c.energy,
      reflection: nn(c.reflection),
      gratitude: c.gratitude,
    }),
    fromRow: (r) =>
      parse(DailyCheckInSchema, {
        date: r.date,
        mood: r.mood,
        energy: r.energy,
        reflection: r.reflection,
        gratitude: r.gratitude ?? [],
      }),
  }),
  def({
    key: "journal",
    table: "journal_entries",
    keyColumn: "id",
    keyOf: (j) => j.id,
    toRow: (j) => ({ id: j.id, date: j.date, text: j.text, created_at: iso(j.createdAt) }),
    fromRow: (r) => parse(JournalEntrySchema, { id: r.id, date: r.date, text: r.text, createdAt: ms(r.created_at) }),
  }),
  def({
    key: "reminders",
    table: "reminders",
    keyColumn: "id",
    keyOf: (r) => r.id,
    toRow: (r) => ({ id: r.id, text: r.text, cue: nn(r.when), enabled: r.enabled }),
    fromRow: (r) => parse(ReminderSchema, { id: r.id, text: r.text, when: r.cue, enabled: r.enabled }),
  }),
  def({
    key: "trackers",
    table: "trackers",
    keyColumn: "id",
    optional: true,
    keyOf: (t) => t.id,
    toRow: (t) => ({
      id: t.id,
      template_id: nn(t.templateId),
      name: t.name,
      icon: t.icon,
      tint: t.tint,
      area: t.area,
      type: t.type,
      target: nn(t.target),
      unit: nn(t.unit),
      step: nn(t.step),
      combine: nn(t.combine),
      stay_under: nn(t.under),
      frequency: t.frequency,
      days: t.days,
      reminder: nn(t.reminder),
      on_dashboard: t.onDashboard,
      xp: Math.round(t.xp),
      effect: t.effect,
      position: t.position,
      paused: t.paused,
      archived: t.archived,
      created_at: iso(t.createdAt),
    }),
    fromRow: (r) =>
      parse(TrackerSchema, {
        id: r.id,
        templateId: r.template_id,
        name: r.name,
        icon: r.icon,
        tint: r.tint,
        area: r.area,
        type: r.type,
        target: r.target,
        unit: r.unit,
        step: r.step,
        combine: r.combine,
        under: r.stay_under,
        frequency: r.frequency,
        days: r.days ?? [],
        reminder: r.reminder,
        onDashboard: r.on_dashboard,
        xp: r.xp,
        effect: r.effect,
        position: r.position,
        paused: r.paused ?? false,
        archived: r.archived,
        createdAt: ms(r.created_at),
      }),
  }),
  def({
    key: "trackerEntries",
    table: "tracker_entries",
    keyColumn: "id",
    optional: true,
    keyOf: (e) => e.id,
    toRow: (e) => ({
      id: e.id,
      tracker_id: e.trackerId,
      date: e.date,
      value: nn(e.value),
      text: nn(e.text),
      xp: Math.round(e.xp),
      created_at: iso(e.createdAt),
    }),
    fromRow: (r) =>
      parse(TrackerEntrySchema, {
        id: r.id,
        trackerId: r.tracker_id,
        date: r.date,
        value: r.value,
        text: r.text,
        xp: r.xp,
        createdAt: ms(r.created_at),
      }),
  }),
] as readonly AnyCollectionDef[];

/** Tables from later migrations, which a project may not have yet. */
export const OPTIONAL_TABLES = new Set<TableName>(COLLECTIONS.filter((c) => c.optional).map((c) => c.table));

export const DAY_NOTES = { table: "day_notes", keyColumn: "date" } as const;

/** Every table the app syncs, with the column that identifies a row in it. */
export const TABLES: Record<TableName, "id" | "date"> = {
  ...(Object.fromEntries(COLLECTIONS.map((c) => [c.table, c.keyColumn])) as Record<Exclude<TableName, "day_notes">, "id" | "date">),
  day_notes: "date",
};

export function collectionFor(table: TableName): AnyCollectionDef | undefined {
  return COLLECTIONS.find((c) => c.table === table);
}

/* ------------------------------------------------------------------ */
/* Day notes: intentions, warm-ups and shutdown steps, one row per day */
/* ------------------------------------------------------------------ */

type DayRecords = Pick<PersistedState, "intentions" | "singingDone" | "shutdownDone">;

export function dayRow(state: DayRecords, date: string): Row {
  return {
    date,
    intention: nn(state.intentions[date]),
    singing_done: state.singingDone[date] ?? [],
    shutdown_done: state.shutdownDone[date] ?? [],
  };
}

export function applyDayRow(state: DayRecords, row: Row): DayRecords {
  const date = typeof row.date === "string" ? row.date : null;
  if (!date) return state;
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  const intentions = { ...state.intentions };
  if (typeof row.intention === "string") intentions[date] = row.intention;
  else delete intentions[date];
  const singing = strings(row.singing_done);
  const shutdown = strings(row.shutdown_done);
  const singingDone = { ...state.singingDone };
  const shutdownDone = { ...state.shutdownDone };
  if (singing.length) singingDone[date] = singing;
  else delete singingDone[date];
  if (shutdown.length) shutdownDone[date] = shutdown;
  else delete shutdownDone[date];
  return { intentions, singingDone, shutdownDone };
}

/* ------------------------------------------------------------------ */
/* Profile: settings and goals                                          */
/* ------------------------------------------------------------------ */

export function profilePatch(settings: Settings): Row {
  return {
    display_name: settings.name,
    theme: settings.theme,
    scene: settings.scene,
    bedtime: settings.bedtime,
    goals: settings.goals,
  };
}

export function settingsFromProfile(row: Row | null | undefined, fallback: Settings): Settings {
  if (!row) return fallback;
  const theme = ThemePrefSchema.safeParse(row.theme);
  const scene = ScenePrefSchema.safeParse(row.scene);
  const goals = GoalsSchema.safeParse({ ...fallback.goals, ...(typeof row.goals === "object" ? row.goals : {}) });
  return {
    name: typeof row.display_name === "string" && row.display_name.trim() ? row.display_name : fallback.name,
    theme: theme.success ? theme.data : fallback.theme,
    scene: scene.success ? scene.data : fallback.scene,
    bedtime: typeof row.bedtime === "string" ? row.bedtime : fallback.bedtime,
    goals: goals.success ? goals.data : fallback.goals,
  };
}
