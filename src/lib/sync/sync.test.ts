import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { buildSeed, emptyData } from "../seed";
import type { PersistedState } from "../types";
import { SyncEngine } from "./engine";
import { applyOps, diffState, emptyOutbox, fullStateOps, outboxSize, overlayOutbox, removeSent, toOps } from "./outbox";
import { fetchRemote, isSetupError, SyncError } from "./remote";
import { TABLES, type Row } from "./tables";

/* ------------------------------------------------------------------ */
/* A tiny in-memory stand-in for the parts of supabase-js we use        */
/* ------------------------------------------------------------------ */

type Reply = { data: unknown; error: { message: string; code?: string } | null; status: number };

type FakeOptions = {
  offline?: boolean;
  maxRows?: number;
  /** Return an error message to refuse a row, like a check constraint would. */
  refuse?: (table: string, row: Row) => string | null;
  /** Tables the project doesn't have, as if the migration hadn't run. */
  missing?: string[];
  onWrite?: () => void;
};

function fakeSupabase(opts: FakeOptions = {}) {
  const tables = new Map<string, Map<string, Row>>();
  const calls: string[] = [];
  const table = (name: string) => {
    if (!tables.has(name)) tables.set(name, new Map());
    return tables.get(name)!;
  };
  // Mimic Postgres: rows go through JSON, timestamps come back as strings.
  const store = (row: Row) => JSON.parse(JSON.stringify(row)) as Row;

  class Query implements PromiseLike<Reply> {
    private filters: [string, unknown][] = [];
    private inFilter: [string, unknown[]] | null = null;
    private rangeFrom = 0;
    private rangeTo = Infinity;
    private orderCol: string | null = null;
    private single = false;
    constructor(
      private name: string,
      private op: "select" | "upsert" | "delete",
      private payload?: Row | Row[],
      private onConflict?: string,
    ) {}
    eq(col: string, v: unknown) {
      this.filters.push([col, v]);
      return this;
    }
    in(col: string, vs: unknown[]) {
      this.inFilter = [col, vs];
      return this;
    }
    order(col: string) {
      this.orderCol = col;
      return this;
    }
    range(from: number, to: number) {
      this.rangeFrom = from;
      this.rangeTo = to;
      return this;
    }
    maybeSingle() {
      this.single = true;
      return this;
    }
    private match(row: Row) {
      return (
        this.filters.every(([c, v]) => row[c] === v) && (!this.inFilter || this.inFilter[1].includes(row[this.inFilter[0]]))
      );
    }
    private run(): Reply {
      if (opts.offline) return { data: null, error: { message: "TypeError: Failed to fetch" }, status: 0 };
      if (opts.missing?.includes(this.name)) {
        return { data: null, error: { message: `Could not find the table 'public.${this.name}'`, code: "PGRST205" }, status: 404 };
      }
      const t = table(this.name);
      if (this.op === "upsert") {
        const rows = Array.isArray(this.payload) ? this.payload : [this.payload!];
        for (const row of rows) {
          const why = opts.refuse?.(this.name, row);
          if (why) return { data: null, error: { message: why, code: "23514" }, status: 400 };
        }
        opts.onWrite?.();
        for (const row of rows) {
          const key = this.onConflict!.split(",").map((c) => row[c]).join("|");
          t.set(key, { ...(t.get(key) ?? {}), ...store(row) });
        }
        calls.push(`upsert ${this.name} ${rows.length}`);
        return { data: null, error: null, status: 201 };
      }
      if (this.op === "delete") {
        let n = 0;
        for (const [k, row] of t) {
          if (!this.match(row)) continue;
          t.delete(k);
          n++;
        }
        calls.push(`delete ${this.name} ${n}`);
        return { data: null, error: null, status: 204 };
      }
      let rows = [...t.values()].filter((r) => this.match(r));
      if (this.orderCol) rows.sort((a, b) => (String(a[this.orderCol!]) < String(b[this.orderCol!]) ? -1 : 1));
      if (this.single) return { data: rows[0] ?? null, error: null, status: 200 };
      const cap = opts.maxRows ?? Infinity;
      rows = rows.slice(this.rangeFrom, Math.min(this.rangeTo + 1, this.rangeFrom + cap));
      return { data: rows, error: null, status: 200 };
    }
    then<A, B>(ok?: ((r: Reply) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
      return Promise.resolve(this.run()).then(ok, bad);
    }
  }

  const client = {
    from: (name: string) => ({
      select: () => new Query(name, "select"),
      upsert: (payload: Row | Row[], o: { onConflict: string }) => new Query(name, "upsert", payload, o.onConflict),
      delete: () => new Query(name, "delete"),
    }),
  };
  return { client: client as unknown as SupabaseClient, tables, calls, opts };
}

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    map: m,
  };
}

const USER = "00000000-0000-4000-8000-000000000001";
const byId = <T extends { id: string }>(l: T[]) => [...l].sort((a, b) => (a.id < b.id ? -1 : 1));

/* ------------------------------------------------------------------ */

describe("diffState", () => {
  it("finds added, changed and removed rows, day notes and settings", () => {
    const a = buildSeed();
    const b: PersistedState = {
      ...a,
      songs: [...a.songs.slice(1), { id: "song_new", title: "Vienna", status: "learning" as const, progress: 5 }].map((s) =>
        s.id === "s2" ? { ...s, progress: 40 } : s,
      ),
      intentions: { ...a.intentions, "2026-12-21": "Play slowly" },
      settings: { ...a.settings, theme: "plum" },
    };
    const ops = diffState(a, b);
    expect(ops.upserts.map((u) => `${u.table}:${u.key}`).sort()).toEqual(["day_notes:2026-12-21", "songs:s2", "songs:song_new"]);
    expect(ops.deletes).toEqual([{ table: "songs", key: "s1" }]);
    expect(ops.profile).toMatchObject({ theme: "plum" });
  });

  it("ignores the timer and anything else that isn't synced", () => {
    const a = buildSeed();
    const ops = diffState(a, { ...a, timer: { kind: "guitar", startedAt: 1, elapsed: 0 } } as PersistedState);
    expect(toOps(applyOps(emptyOutbox(), ops))).toEqual({ upserts: [], deletes: [], profile: undefined });
  });
});

describe("outbox", () => {
  const row = (v: number) => ({ id: "x", v });

  it("collapses repeated changes to one row", () => {
    let o = emptyOutbox();
    o = applyOps(o, { upserts: [{ table: "songs", key: "x", row: row(1) }], deletes: [] });
    o = applyOps(o, { upserts: [{ table: "songs", key: "x", row: row(2) }], deletes: [] });
    expect(outboxSize(o)).toBe(1);
    o = applyOps(o, { upserts: [], deletes: [{ table: "songs", key: "x" }] });
    expect(o).toEqual({ upserts: {}, deletes: { songs: ["x"] } });
    o = applyOps(o, { upserts: [{ table: "songs", key: "x", row: row(3) }], deletes: [] });
    expect(o).toEqual({ upserts: { songs: { x: row(3) } }, deletes: {} });
  });

  it("keeps a row that changed again while it was being sent", () => {
    const first = row(1);
    let o = applyOps(emptyOutbox(), { upserts: [{ table: "songs", key: "x", row: first }], deletes: [] });
    const sending = toOps(o);
    o = applyOps(o, { upserts: [{ table: "songs", key: "x", row: row(2) }], deletes: [] });
    o = removeSent(o, sending);
    expect(o.upserts.songs?.x).toEqual(row(2));
    o = removeSent(o, toOps(o));
    expect(outboxSize(o)).toBe(0);
  });

  it("lays unsent changes over what the server returned", () => {
    const server = buildSeed();
    let o = emptyOutbox();
    o = applyOps(o, diffState(server, { ...server, books: server.books.filter((b) => b.id !== "b5") }));
    o = applyOps(o, diffState(server, { ...server, intentions: { "2026-12-21": "Read by the window" } }));
    const merged = overlayOutbox(server, o);
    expect(merged.books.map((b) => b.id)).not.toContain("b5");
    expect(merged.intentions["2026-12-21"]).toBe("Read by the window");
  });
});

describe("SyncEngine", () => {
  it("stores the closest original theme until the themes migration runs, and the device keeps its pick", async () => {
    const original = ["cream", "plum", "sky"];
    let migrated = false;
    const fake = fakeSupabase({
      refuse: (t, r) => (t === "profiles" && !migrated && typeof r.theme === "string" && !original.includes(r.theme) ? "violates check constraint \"profiles_theme_check\"" : null),
    });
    const engine = new SyncEngine(fake.client, USER, memoryStorage());
    const seed = buildSeed();
    engine.record(diffState(seed, { ...seed, settings: { ...seed.settings, theme: "observatory" } }));
    const res = await engine.push();
    expect(res.reasons).toEqual([]);
    expect(engine.pending).toBe(0);
    expect(fake.tables.get("profiles")!.get(USER)!.theme).toBe("plum");

    // Reading back: the server says plum, this device still shows the Observatory.
    const snap = await fetchRemote(fake.client, USER, emptyData());
    expect(snap.state.settings.theme).toBe("plum");
    expect(engine.merge(snap, "observatory").settings.theme).toBe("observatory");
    // A real change elsewhere still comes through.
    expect(engine.merge(snap, "tidepool").settings.theme).toBe("plum");

    // Once the migration runs, the exact theme is stored and nothing is held back.
    migrated = true;
    engine.record(diffState(seed, { ...seed, settings: { ...seed.settings, theme: "felt" } }));
    await engine.push();
    expect(fake.tables.get("profiles")!.get(USER)!.theme).toBe("felt");
    const after = await fetchRemote(fake.client, USER, emptyData());
    expect(engine.merge(after, "riso").settings.theme).toBe("felt");
  });

  it("round-trips the whole demo through the server", async () => {
    const fake = fakeSupabase();
    const engine = new SyncEngine(fake.client, USER, memoryStorage());
    const seed = buildSeed();
    engine.record(fullStateOps(seed, emptyData()));
    await engine.push();
    expect(engine.pending).toBe(0);
    for (const [name, rows] of fake.tables) {
      if (name === "profiles") continue;
      for (const r of rows.values()) expect(r.user_id, name).toBe(USER);
    }

    const snap = await fetchRemote(fake.client, USER, emptyData());
    expect(snap.onboarded).toBe(true);
    for (const key of ["logs", "tasks", "songs", "tones", "books", "bookNotes", "projects", "shipped", "learning", "journal", "reminders", "trackers", "trackerEntries"] as const) {
      expect(byId(snap.state[key] as { id: string }[]), key).toEqual(byId(seed[key] as { id: string }[]));
    }
    expect(snap.state.checkIns).toEqual([...seed.checkIns].sort((a, b) => (a.date < b.date ? -1 : 1)));
    expect(snap.state.settings).toEqual(seed.settings);
    expect(snap.state.logs.map((l) => l.createdAt)).toEqual([...seed.logs.map((l) => l.createdAt)].sort((a, b) => a - b));
  });

  it("keeps changes queued while offline, then sends them", async () => {
    const fake = fakeSupabase({ offline: true });
    const storage = memoryStorage();
    const engine = new SyncEngine(fake.client, USER, storage);
    const seed = buildSeed();
    engine.record(diffState(seed, { ...seed, songs: [...seed.songs, { id: "song_a", title: "Vienna", status: "learning", progress: 0 }] }));
    await expect(engine.push()).rejects.toSatisfy((e: unknown) => e instanceof SyncError && e.transient);
    expect(engine.pending).toBe(1);

    // A reload keeps the queue.
    const reloaded = new SyncEngine(fake.client, USER, storage);
    expect(reloaded.pending).toBe(1);
    fake.opts.offline = false;
    await reloaded.push();
    expect(reloaded.pending).toBe(0);
    expect(fake.tables.get("songs")?.get(`${USER}|song_a`)?.title).toBe("Vienna");
  });

  it("drops a row the server refuses without holding back the rest", async () => {
    const fake = fakeSupabase({ refuse: (t, r) => (t === "songs" && r.id === "bad" ? "violates check constraint" : null) });
    const engine = new SyncEngine(fake.client, USER, memoryStorage());
    const seed = buildSeed();
    engine.record(
      diffState(seed, {
        ...seed,
        songs: [
          ...seed.songs,
          { id: "bad", title: "x", status: "learning", progress: 500 },
          { id: "good", title: "Vienna", status: "learning", progress: 0 },
        ],
      }),
    );
    const res = await engine.push();
    expect(res.reasons).toEqual([{ table: "songs", key: "bad", message: "violates check constraint" }]);
    expect(engine.pending).toBe(0);
    expect(fake.tables.get("songs")?.has(`${USER}|good`)).toBe(true);
  });

  it("keeps changes when a table is missing instead of dropping them", async () => {
    const fake = fakeSupabase({ missing: ["songs"] });
    const engine = new SyncEngine(fake.client, USER, memoryStorage());
    const seed = buildSeed();
    engine.record(diffState(seed, { ...seed, songs: [...seed.songs, { id: "song_a", title: "Vienna", status: "learning", progress: 0 }] }));
    await expect(engine.push()).rejects.toSatisfy(isSetupError);
    expect(engine.pending).toBe(1);
    await expect(engine.pull(emptyData())).rejects.toSatisfy(isSetupError);

    fake.opts.missing = [];
    await engine.push();
    expect(engine.pending).toBe(0);
    expect(fake.tables.get("songs")?.get(`${USER}|song_a`)?.title).toBe("Vienna");
  });

  it("syncs everything else while the trackers migration hasn't run", async () => {
    const fake = fakeSupabase({ missing: ["trackers", "tracker_entries"] });
    const engine = new SyncEngine(fake.client, USER, memoryStorage());
    const seed = buildSeed();
    const song = { id: "song_a", title: "Vienna", status: "learning" as const, progress: 0 };
    const meditation = seed.trackers.find((t) => t.templateId === "meditation")!;
    const entry = { id: "e_new", trackerId: meditation.id, date: "2026-12-22", value: 10, xp: 20, createdAt: 1 };
    const next = { ...seed, songs: [...seed.songs, song], trackerEntries: [...seed.trackerEntries, entry] };
    engine.record(diffState(seed, next));

    // The song lands; the entry waits on the device and the push reports why.
    await expect(engine.push()).rejects.toSatisfy(isSetupError);
    expect(fake.tables.get("songs")?.get(`${USER}|song_a`)?.title).toBe("Vienna");
    expect(engine.pending).toBe(1);

    // Pulling still works, reads the missing tables as empty, and keeps the queued entry.
    const snap = await engine.pull(emptyData());
    expect(snap.missing).toEqual(["trackers", "tracker_entries"]);
    expect(snap.state.trackerEntries).toEqual([]);
    expect(engine.merge(snap).trackerEntries.map((e) => e.id)).toEqual(["e_new"]);

    fake.opts.missing = [];
    await engine.push();
    expect(engine.pending).toBe(0);
    expect(fake.tables.get("tracker_entries")?.get(`${USER}|e_new`)?.value).toBe(10);
  });

  it("round-trips a custom tracker", async () => {
    const fake = fakeSupabase();
    const engine = new SyncEngine(fake.client, USER, memoryStorage());
    const base = emptyData();
    const tracker = {
      id: "trk_1",
      name: "Push-ups",
      icon: "dumbbell",
      tint: "sky" as const,
      area: "health" as const,
      type: "counter" as const,
      target: 30,
      unit: "reps",
      step: 10,
      frequency: "days" as const,
      days: [1, 3, 5],
      reminder: "07:30",
      onDashboard: false,
      xp: 15,
      effect: "sunlight" as const,
      position: 3,
      paused: true,
      archived: false,
      createdAt: 1_766_000_000_000,
    };
    engine.record(diffState(base, { ...base, trackers: [tracker] }));
    await engine.push();
    const snap = await fetchRemote(fake.client, USER, emptyData());
    expect(snap.state.trackers).toEqual([tracker]);
  });

  it("keeps an edit made while a push is in flight", async () => {
    const seed = buildSeed();
    const box: { engine?: SyncEngine } = {};
    let once = false;
    const fake = fakeSupabase({
      onWrite: () => {
        if (once) return;
        once = true;
        const b = { ...seed, songs: seed.songs.map((s) => (s.id === "s1" ? { ...s, progress: 99 } : s)) };
        box.engine!.record(diffState(seed, b));
      },
    });
    const engine = (box.engine = new SyncEngine(fake.client, USER, memoryStorage()));
    engine.record(diffState(seed, { ...seed, songs: seed.songs.map((s) => (s.id === "s1" ? { ...s, progress: 50 } : s)) }));
    await engine.push();
    expect(engine.pending).toBe(1);
    await engine.push();
    expect(fake.tables.get("songs")?.get(`${USER}|s1`)?.progress).toBe(99);
  });

  it("reads every row even when the server caps rows per request", async () => {
    const fake = fakeSupabase({ maxRows: 300 });
    const engine = new SyncEngine(fake.client, USER, memoryStorage());
    const seed = buildSeed();
    const many = Array.from({ length: 1234 }, (_, i) => ({ ...seed.logs[0], id: `log_${String(i).padStart(5, "0")}`, createdAt: i }));
    engine.record(fullStateOps({ ...seed, logs: many }, emptyData()));
    await engine.push();
    const snap = await fetchRemote(fake.client, USER, emptyData());
    expect(snap.state.logs).toHaveLength(1234);
  });

  it("knows every table's key column", () => {
    expect(TABLES.daily_check_ins).toBe("date");
    expect(TABLES.day_notes).toBe("date");
    expect(TABLES.activity_logs).toBe("id");
  });
});
