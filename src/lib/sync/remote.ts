/**
 * Talking to Supabase: pull everything for one account, push the outbox.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { ORIGINAL_THEMES, originalTheme } from "../themes";
import { ThemePrefSchema, type PersistedState, type ThemePref } from "../types";
import { compareIds } from "../utils";
import type { Ops } from "./outbox";
import {
  applyDayRow,
  COLLECTIONS,
  DAY_NOTES,
  OPTIONAL_TABLES,
  settingsFromProfile,
  TABLES,
  type Row,
  type TableName,
} from "./tables";

export type Synced = Omit<PersistedState, "timer" | "version">;

/* ------------------------------------------------------------------ */
/* Errors                                                               */
/* ------------------------------------------------------------------ */

type ErrorLike = { message?: string; code?: string } | null | undefined;

export class SyncError extends Error {
  constructor(
    message: string,
    readonly transient: boolean,
    readonly code?: string,
  ) {
    super(message);
    this.name = "SyncError";
  }
}

const NETWORK = /fetch|network|load failed|timed? ?out|ECONN|ENOTFOUND|abort/i;

/**
 * The project is missing a Roomtone table or column (migration not run, or an
 * older one). That's a setup problem, not a bad row, so nothing is dropped:
 * changes stay queued until the schema is fixed.
 */
const SETUP_CODES = new Set(["PGRST205", "PGRST204", "42P01", "42703"]);
export const isSetupError = (e: unknown) => e instanceof SyncError && !!e.code && SETUP_CODES.has(e.code);

/** Network trouble, server errors, rate limits, expired tokens and a missing schema are worth retrying. */
export function toSyncError(error: ErrorLike, status: number | undefined): SyncError {
  const message = error?.message || "Sync failed";
  const code = error?.code || undefined;
  const transient =
    !status ||
    status >= 500 ||
    status === 408 ||
    status === 429 ||
    status === 401 ||
    code === "PGRST301" ||
    code === "PGRST303" ||
    (!!code && SETUP_CODES.has(code)) ||
    NETWORK.test(message);
  return new SyncError(message, transient, code);
}

export const isTransient = (e: unknown) => !(e instanceof SyncError) || e.transient;

/* ------------------------------------------------------------------ */
/* Pull                                                                 */
/* ------------------------------------------------------------------ */

export type RemoteSnapshot = {
  state: Synced;
  /** Tables from a newer migration that this project doesn't have yet. */
  missing: TableName[];
  /** Whether the person has finished first-run setup. */
  onboarded: boolean;
  hasData: boolean;
  displayName: string | null;
  startedAt: number;
};

const PAGE = 1000;

async function fetchAll(client: SupabaseClient, table: TableName, userId: string): Promise<Row[]> {
  const keyColumn = TABLES[table];
  const rows: Row[] = [];
  // Page until an empty page, so a server row cap below PAGE can't cut the list short.
  for (let from = 0; ; ) {
    const { data, error, status } = await client
      .from(table)
      .select("*")
      .eq("user_id", userId)
      .order(keyColumn, { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw toSyncError(error, status);
    if (!data || data.length === 0) break;
    rows.push(...(data as Row[]));
    from += data.length;
  }
  return rows;
}

const newestFirst = <T extends { date: string; id: string }>(a: T, b: T) =>
  a.date !== b.date ? (a.date < b.date ? 1 : -1) : -compareIds(a.id, b.id);

/** Put each list back in the order the store keeps it. */
function ordered<K extends keyof Synced>(key: K, list: Synced[K]): Synced[K] {
  const l = [...(list as unknown[])] as never[];
  switch (key) {
    case "logs":
      return (l as Synced["logs"]).sort((a, b) => a.createdAt - b.createdAt || compareIds(a.id, b.id)) as Synced[K];
    case "journal":
      return (l as Synced["journal"]).sort((a, b) => b.createdAt - a.createdAt) as Synced[K];
    case "bookNotes":
      return (l as Synced["bookNotes"]).sort(newestFirst) as Synced[K];
    case "shipped":
      return (l as Synced["shipped"]).sort(newestFirst) as Synced[K];
    case "checkIns":
      return (l as Synced["checkIns"]).sort((a, b) => (a.date < b.date ? -1 : 1)) as Synced[K];
    default:
      return (l as { id: string }[]).sort((a, b) => compareIds(a.id, b.id)) as Synced[K];
  }
}

export async function fetchRemote(client: SupabaseClient, userId: string, empty: Synced): Promise<RemoteSnapshot> {
  const startedAt = Date.now();
  const missing: TableName[] = [];
  // A table from a newer migration that isn't there yet reads as empty.
  const fetchCollection = (table: TableName) =>
    fetchAll(client, table, userId).catch((e: unknown) => {
      if (!OPTIONAL_TABLES.has(table) || !isSetupError(e)) throw e;
      missing.push(table);
      return [] as Row[];
    });
  const profileQuery = client.from("profiles").select("*").eq("id", userId).maybeSingle();
  const [profileRes, dayRows, ...collections] = await Promise.all([
    profileQuery,
    fetchAll(client, DAY_NOTES.table, userId),
    ...COLLECTIONS.map((c) => fetchCollection(c.table)),
  ]);
  if (profileRes.error) throw toSyncError(profileRes.error, profileRes.status);
  const profile = (profileRes.data ?? null) as Row | null;

  let state: Synced = { ...empty, settings: settingsFromProfile(profile, empty.settings) };
  let hasData = dayRows.length > 0;
  COLLECTIONS.forEach((def, i) => {
    const fromRow = def.fromRow as (row: Row) => unknown;
    const items = collections[i].map((row) => fromRow(row)).filter((x) => x !== null);
    if (items.length) hasData = true;
    state = { ...state, [def.key]: ordered(def.key, items as never) };
  });
  let days: Pick<Synced, "intentions" | "singingDone" | "shutdownDone"> = {
    intentions: {},
    singingDone: {},
    shutdownDone: {},
  };
  for (const row of dayRows) days = applyDayRow(days, row);
  state = { ...state, ...days };

  return {
    state,
    missing,
    hasData,
    onboarded: Boolean(profile?.onboarded_at) || hasData,
    displayName: typeof profile?.display_name === "string" ? profile.display_name : null,
    startedAt,
  };
}

/* ------------------------------------------------------------------ */
/* Push                                                                 */
/* ------------------------------------------------------------------ */

export type Rejection = { table: TableName | "profiles"; key: string; message: string };

export type PushResult = {
  sent: Ops;
  /** Changes the server refused for good; they're dropped so they can't block the rest. */
  rejected: Ops;
  reasons: Rejection[];
  /** Set when pushing stopped on a retryable error; the rest stays queued. */
  transient?: SyncError;
  /** The database only knows the original themes, so the closest one was stored instead. */
  themeFallback?: boolean;
};

const CHUNK_UPSERT = 500;
/** Postgres: a value failed a check constraint. */
const CHECK_VIOLATION = "23514";
const CHUNK_DELETE = 100;

function chunks<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** Group by table, with tables from newer migrations last so a missing one can't hold up the rest. */
function groupBy<T extends { table: TableName }>(list: T[]) {
  const map = new Map<TableName, T[]>();
  for (const item of list) map.set(item.table, [...(map.get(item.table) ?? []), item]);
  return [...map].sort(([a], [b]) => Number(OPTIONAL_TABLES.has(a)) - Number(OPTIONAL_TABLES.has(b)));
}

export async function pushOps(client: SupabaseClient, userId: string, ops: Ops): Promise<PushResult> {
  const sent: Ops = { upserts: [], deletes: [] };
  const rejected: Ops = { upserts: [], deletes: [] };
  const reasons: Rejection[] = [];
  // A table from a newer migration that isn't there yet: skip it, send the rest, report it at the end.
  let missingTable: SyncError | undefined;
  const skip = (table: TableName, e: SyncError) => {
    if (!OPTIONAL_TABLES.has(table) || !isSetupError(e)) return false;
    missingTable ??= e;
    return true;
  };
  let themeFallback = false;
  const done = (transient?: SyncError): PushResult => ({ sent, rejected, reasons, transient: transient ?? missingTable, themeFallback });

  if (ops.profile) {
    let { error, status } = await client.from("profiles").upsert({ id: userId, ...ops.profile }, { onConflict: "id" });
    // Before the themes migration the database only allows the first three
    // themes. Store the closest of those; the device keeps the exact choice.
    const theme = ops.profile.theme;
    if (error?.code === CHECK_VIOLATION && typeof theme === "string" && !ORIGINAL_THEMES.has(theme) && ThemePrefSchema.safeParse(theme).success) {
      ({ error, status } = await client
        .from("profiles")
        .upsert({ id: userId, ...ops.profile, theme: originalTheme(theme as ThemePref) }, { onConflict: "id" }));
      themeFallback = !error;
    }
    if (error) {
      const e = toSyncError(error, status);
      if (e.transient) return done(e);
      rejected.profile = ops.profile;
      reasons.push({ table: "profiles", key: userId, message: e.message });
    } else {
      sent.profile = ops.profile;
    }
  }

  upserts: for (const [table, items] of groupBy(ops.upserts)) {
    const onConflict = `user_id,${TABLES[table]}`;
    for (const batch of chunks(items, CHUNK_UPSERT)) {
      const rows = batch.map((u) => ({ ...u.row, user_id: userId }));
      const { error, status } = await client.from(table).upsert(rows, { onConflict });
      if (!error) {
        sent.upserts.push(...batch);
        continue;
      }
      const e = toSyncError(error, status);
      if (skip(table, e)) continue upserts;
      if (e.transient) return done(e);
      // One bad row shouldn't hold back the rest: retry the batch row by row.
      for (const item of batch) {
        const single = await client.from(table).upsert({ ...item.row, user_id: userId }, { onConflict });
        if (!single.error) {
          sent.upserts.push(item);
          continue;
        }
        const se = toSyncError(single.error, single.status);
        if (se.transient) return done(se);
        rejected.upserts.push(item);
        reasons.push({ table, key: item.key, message: se.message });
      }
    }
  }

  deletes: for (const [table, items] of groupBy(ops.deletes)) {
    for (const batch of chunks(items, CHUNK_DELETE)) {
      const { error, status } = await client
        .from(table)
        .delete()
        .eq("user_id", userId)
        .in(
          TABLES[table],
          batch.map((d) => d.key),
        );
      if (!error) {
        sent.deletes.push(...batch);
        continue;
      }
      const e = toSyncError(error, status);
      if (skip(table, e)) continue deletes;
      if (e.transient) return done(e);
      rejected.deletes.push(...batch);
      for (const d of batch) reasons.push({ table, key: d.key, message: e.message });
    }
  }

  return done();
}
