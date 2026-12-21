/**
 * The outbox holds changes made on this device that the server hasn't
 * confirmed yet. Changes to the same row collapse into one, so a song edited
 * five times while offline is sent once.
 */
import type { PersistedState } from "../types";
import {
  applyDayRow,
  collectionFor,
  COLLECTIONS,
  dayRow,
  profilePatch,
  settingsFromProfile,
  type AnyCollectionDef,
  type Row,
  type TableName,
} from "./tables";

export type Outbox = {
  upserts: Partial<Record<TableName, Record<string, Row>>>;
  deletes: Partial<Record<TableName, string[]>>;
  /** Columns of the profile row to write. */
  profile?: Row;
};

export type Ops = {
  upserts: { table: TableName; key: string; row: Row }[];
  deletes: { table: TableName; key: string }[];
  profile?: Row;
};

export const emptyOutbox = (): Outbox => ({ upserts: {}, deletes: {} });

export function isEmptyOps(ops: Ops) {
  return ops.upserts.length === 0 && ops.deletes.length === 0 && !ops.profile;
}

export function outboxSize(o: Outbox) {
  let n = o.profile ? 1 : 0;
  for (const rows of Object.values(o.upserts)) n += Object.keys(rows ?? {}).length;
  for (const keys of Object.values(o.deletes)) n += keys?.length ?? 0;
  return n;
}

/* ------------------------------------------------------------------ */
/* Diff: what changed between two versions of the store                */
/* ------------------------------------------------------------------ */

type Synced = Omit<PersistedState, "timer" | "version">;

function diffCollection(def: AnyCollectionDef, prev: readonly unknown[], next: readonly unknown[], ops: Ops) {
  if (prev === next) return;
  const keyOf = def.keyOf as (item: unknown) => string;
  const toRow = def.toRow as (item: unknown) => Row;
  const before = new Map(prev.map((item) => [keyOf(item), item]));
  const seen = new Set<string>();
  for (const item of next) {
    const key = keyOf(item);
    seen.add(key);
    // The store replaces an item only when it changes, so identity is enough.
    if (before.get(key) !== item) ops.upserts.push({ table: def.table, key, row: toRow(item) });
  }
  for (const key of before.keys()) if (!seen.has(key)) ops.deletes.push({ table: def.table, key });
}

export function diffState(prev: Synced, next: Synced): Ops {
  const ops: Ops = { upserts: [], deletes: [] };
  for (const def of COLLECTIONS) {
    diffCollection(def, prev[def.key], next[def.key], ops);
  }

  const dates = new Set<string>();
  for (const rec of ["intentions", "singingDone", "shutdownDone"] as const) {
    if (prev[rec] === next[rec]) continue;
    const keys = new Set([...Object.keys(prev[rec]), ...Object.keys(next[rec])]);
    for (const date of keys) if (prev[rec][date] !== next[rec][date]) dates.add(date);
  }
  for (const date of dates) ops.upserts.push({ table: "day_notes", key: date, row: dayRow(next, date) });

  if (prev.settings !== next.settings) ops.profile = profilePatch(next.settings);
  return ops;
}

/** Everything in a state, as if it were all new. */
export function fullStateOps(state: Synced, empty: Synced): Ops {
  return diffState(empty, state);
}

/* ------------------------------------------------------------------ */
/* Coalescing                                                           */
/* ------------------------------------------------------------------ */

export function applyOps(outbox: Outbox, ops: Ops): Outbox {
  const upserts = { ...outbox.upserts };
  const deletes = { ...outbox.deletes };
  for (const { table, key, row } of ops.upserts) {
    upserts[table] = { ...upserts[table], [key]: row };
    if (deletes[table]?.includes(key)) deletes[table] = deletes[table]!.filter((k) => k !== key);
  }
  for (const { table, key } of ops.deletes) {
    if (upserts[table] && key in upserts[table]!) {
      const { [key]: _gone, ...rest } = upserts[table]!;
      void _gone;
      upserts[table] = rest;
    }
    if (!deletes[table]?.includes(key)) deletes[table] = [...(deletes[table] ?? []), key];
  }
  const profile = ops.profile ? { ...outbox.profile, ...ops.profile } : outbox.profile;
  return prune({ upserts, deletes, profile });
}

/** What a push attempt confirmed. Rows are compared by identity. */
export type Sent = Ops;

/**
 * Remove confirmed changes. A row changed again while the request was in
 * flight is a different object, so it stays queued.
 */
export function removeSent(outbox: Outbox, sent: Sent): Outbox {
  const upserts = { ...outbox.upserts };
  const deletes = { ...outbox.deletes };
  for (const { table, key, row } of sent.upserts) {
    if (upserts[table]?.[key] === row) {
      const { [key]: _gone, ...rest } = upserts[table]!;
      void _gone;
      upserts[table] = rest;
    }
  }
  for (const { table, key } of sent.deletes) {
    if (deletes[table]) deletes[table] = deletes[table]!.filter((k) => k !== key);
  }
  const profile = sent.profile && outbox.profile === sent.profile ? undefined : outbox.profile;
  return prune({ upserts, deletes, profile });
}

function prune(o: Outbox): Outbox {
  const upserts: Outbox["upserts"] = {};
  const deletes: Outbox["deletes"] = {};
  for (const [t, rows] of Object.entries(o.upserts)) if (rows && Object.keys(rows).length) upserts[t as TableName] = rows;
  for (const [t, keys] of Object.entries(o.deletes)) if (keys && keys.length) deletes[t as TableName] = keys;
  return o.profile ? { upserts, deletes, profile: o.profile } : { upserts, deletes };
}

/** The outbox as a flat list of operations, for sending. */
export function toOps(o: Outbox): Ops {
  const ops: Ops = { upserts: [], deletes: [], profile: o.profile };
  for (const [table, rows] of Object.entries(o.upserts)) {
    for (const [key, row] of Object.entries(rows ?? {})) ops.upserts.push({ table: table as TableName, key, row });
  }
  for (const [table, keys] of Object.entries(o.deletes)) {
    for (const key of keys ?? []) ops.deletes.push({ table: table as TableName, key });
  }
  return ops;
}

/* ------------------------------------------------------------------ */
/* Overlay: server data with this device's unsent changes on top        */
/* ------------------------------------------------------------------ */

export function overlayOutbox<S extends Synced>(state: S, outbox: Outbox): S {
  let next: S = { ...state };
  for (const [table, rows] of Object.entries(outbox.upserts) as [TableName, Record<string, Row>][]) {
    if (table === "day_notes") {
      for (const row of Object.values(rows)) next = { ...next, ...applyDayRow(next, row) };
      continue;
    }
    const def = collectionFor(table);
    if (!def) continue;
    const keyOf = def.keyOf as (item: unknown) => string;
    const list = [...(next[def.key] as unknown[])];
    for (const [key, row] of Object.entries(rows)) {
      const item = def.fromRow(row);
      if (!item) continue;
      const i = list.findIndex((x) => keyOf(x) === key);
      if (i >= 0) list[i] = item;
      else list.push(item);
    }
    next = { ...next, [def.key]: list };
  }
  for (const [table, keys] of Object.entries(outbox.deletes) as [TableName, string[]][]) {
    const def = collectionFor(table);
    if (!def) continue;
    const keyOf = def.keyOf as (item: unknown) => string;
    const gone = new Set(keys);
    next = { ...next, [def.key]: (next[def.key] as unknown[]).filter((x) => !gone.has(keyOf(x))) };
  }
  if (outbox.profile) next = { ...next, settings: settingsFromProfile({ ...profilePatch(next.settings), ...outbox.profile }, next.settings) };
  return next;
}

/* ------------------------------------------------------------------ */
/* Storage                                                              */
/* ------------------------------------------------------------------ */

export const outboxKey = (userId: string) => `roomtone:outbox:${userId}`;

export function loadOutbox(storage: Pick<Storage, "getItem">, userId: string): Outbox {
  try {
    const raw = storage.getItem(outboxKey(userId));
    if (!raw) return emptyOutbox();
    const parsed = JSON.parse(raw) as Outbox;
    if (typeof parsed !== "object" || !parsed || typeof parsed.upserts !== "object" || typeof parsed.deletes !== "object") {
      return emptyOutbox();
    }
    return prune(parsed);
  } catch {
    return emptyOutbox();
  }
}

export function saveOutbox(storage: Pick<Storage, "setItem" | "removeItem">, userId: string, outbox: Outbox) {
  try {
    if (outboxSize(outbox) === 0) storage.removeItem(outboxKey(userId));
    else storage.setItem(outboxKey(userId), JSON.stringify(outbox));
  } catch {
    // Storage full or unavailable: the in-memory outbox still syncs this session.
  }
}
