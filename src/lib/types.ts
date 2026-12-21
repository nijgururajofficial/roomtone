import { z } from "zod";

export const CategorySchema = z.enum(["guitar", "code", "reading", "life"]);
export type Category = z.infer<typeof CategorySchema>;

export const ActivityTypeSchema = z.enum([
  "guitar",
  "singing",
  "coding",
  "ship",
  "reading",
  "sleep",
  "water",
  "walk",
  "mood",
  "little",
]);
export type ActivityType = z.infer<typeof ActivityTypeSchema>;

export const ActivityLogSchema = z.object({
  id: z.string(),
  category: CategorySchema,
  type: ActivityTypeSchema,
  date: z.string(), // yyyy-MM-dd, local
  minutes: z.number().optional(),
  value: z.number().optional(),
  note: z.string().optional(),
  xp: z.number(),
  createdAt: z.number(),
});
export type ActivityLog = z.infer<typeof ActivityLogSchema>;

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: CategorySchema,
  minutes: z.number(),
  date: z.string(),
  done: z.boolean(),
  doneAt: z.number().optional(),
  logId: z.string().optional(),
});
export type Task = z.infer<typeof TaskSchema>;

export const SongStatusSchema = z.enum(["learning", "polishing", "performable"]);
export type SongStatus = z.infer<typeof SongStatusSchema>;

export const SongSchema = z.object({
  id: z.string(),
  title: z.string(),
  artist: z.string().optional(),
  status: SongStatusSchema,
  progress: z.number(),
  toneNotes: z.string().optional(),
});
export type Song = z.infer<typeof SongSchema>;

export const TonePresetSchema = z.object({
  id: z.string(),
  name: z.string(),
  amp: z.string(),
  drive: z.number(),
  bass: z.number(),
  mid: z.number(),
  treble: z.number(),
  fx: z.string(),
  pickup: z.string(),
  notes: z.string().optional(),
});
export type TonePreset = z.infer<typeof TonePresetSchema>;

export const BookStatusSchema = z.enum(["reading", "finished", "want"]);
export type BookStatus = z.infer<typeof BookStatusSchema>;

export const BookSchema = z.object({
  id: z.string(),
  title: z.string(),
  author: z.string().optional(),
  totalPages: z.number().optional(),
  currentPage: z.number(),
  status: BookStatusSchema,
  finishedOn: z.string().optional(),
  hue: z.number().optional(),
});
export type Book = z.infer<typeof BookSchema>;

export const BookNoteSchema = z.object({
  id: z.string(),
  bookId: z.string(),
  kind: z.enum(["note", "highlight"]),
  text: z.string(),
  page: z.number().optional(),
  date: z.string(),
});
export type BookNote = z.infer<typeof BookNoteSchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  nextAction: z.string(),
  status: z.enum(["active", "paused", "shipped"]),
});
export type Project = z.infer<typeof ProjectSchema>;

export const ShippedSchema = z.object({
  id: z.string(),
  projectId: z.string().optional(),
  title: z.string(),
  date: z.string(),
});
export type Shipped = z.infer<typeof ShippedSchema>;

export const LearningItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  done: z.boolean(),
});
export type LearningItem = z.infer<typeof LearningItemSchema>;

export const MoodSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);
export type Mood = z.infer<typeof MoodSchema>;

export const DailyCheckInSchema = z.object({
  date: z.string(),
  mood: MoodSchema,
  energy: z.number(),
  reflection: z.string().optional(),
  gratitude: z.array(z.string()),
});
export type DailyCheckIn = z.infer<typeof DailyCheckInSchema>;

export const JournalEntrySchema = z.object({
  id: z.string(),
  date: z.string(),
  text: z.string(),
  createdAt: z.number(),
});
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

export const ReminderSchema = z.object({
  id: z.string(),
  text: z.string(),
  when: z.string().optional(),
  enabled: z.boolean(),
});
export type Reminder = z.infer<typeof ReminderSchema>;

export const TimerKindSchema = z.enum(["guitar", "singing", "coding", "reading"]);
export type TimerKind = z.infer<typeof TimerKindSchema>;

export const TimerSchema = z.object({
  kind: TimerKindSchema,
  startedAt: z.number().nullable(), // null while paused
  elapsed: z.number(), // ms banked before the current run
  label: z.string().optional(),
});
export type Timer = z.infer<typeof TimerSchema>;

export const ScenePrefSchema = z.enum(["auto", "morning", "afternoon", "golden", "night", "rainy"]);
export type ScenePref = z.infer<typeof ScenePrefSchema>;

export const ThemePrefSchema = z.enum(["cream", "plum", "sky"]);
export type ThemePref = z.infer<typeof ThemePrefSchema>;

export const GoalsSchema = z.object({
  guitarMin: z.number(),
  codeMin: z.number(),
  pages: z.number(),
  sleepHours: z.number(),
  water: z.number(),
  walkMin: z.number(),
});
export type Goals = z.infer<typeof GoalsSchema>;

export const SettingsSchema = z.object({
  name: z.string(),
  theme: ThemePrefSchema,
  scene: ScenePrefSchema,
  goals: GoalsSchema,
  bedtime: z.string(), // HH:mm
});
export type Settings = z.infer<typeof SettingsSchema>;

export const PersistedSchema = z.object({
  version: z.number(),
  settings: SettingsSchema,
  logs: z.array(ActivityLogSchema),
  tasks: z.array(TaskSchema),
  songs: z.array(SongSchema),
  tones: z.array(TonePresetSchema),
  books: z.array(BookSchema),
  bookNotes: z.array(BookNoteSchema),
  projects: z.array(ProjectSchema),
  shipped: z.array(ShippedSchema),
  learning: z.array(LearningItemSchema),
  checkIns: z.array(DailyCheckInSchema),
  journal: z.array(JournalEntrySchema),
  reminders: z.array(ReminderSchema),
  intentions: z.record(z.string(), z.string()),
  singingDone: z.record(z.string(), z.array(z.string())),
  shutdownDone: z.record(z.string(), z.array(z.string())),
  timer: TimerSchema.nullable(),
});
export type PersistedState = z.infer<typeof PersistedSchema>;
