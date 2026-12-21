/**
 * Applies the real migration to an in-memory Postgres (PGlite) with a small
 * stand-in for Supabase's auth schema and roles, then checks that row level
 * security keeps every person inside their own rows.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS = join(__dirname, "..", "migrations");
const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

// The pieces of a Supabase database that the migration relies on.
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb not null default '{}');
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`;

let db: PGlite;

async function as(user: string | "anon") {
  await db.exec("reset role");
  if (user === "anon") {
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
    await db.exec("set role anon");
  } else {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
    await db.exec("set role authenticated");
  }
}

async function asAdmin() {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
}

const count = async (sql: string, params: unknown[] = []) =>
  Number((await db.query<{ n: number }>(`select count(*)::int as n from (${sql}) q`, params)).rows[0].n);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, 'a@example.test', $2)`, [
    A,
    JSON.stringify({ full_name: "Maya Rivers" }),
  ]);
  await db.query(`insert into auth.users (id, email) values ($1, 'b@example.test')`, [B]);
});

afterAll(async () => {
  await db?.close();
});

describe("profiles", () => {
  it("are created on sign-up, named from the Google account", async () => {
    await asAdmin();
    const rows = (await db.query<{ id: string; display_name: string }>("select id, display_name from public.profiles order by id")).rows;
    expect(rows).toEqual([
      { id: A, display_name: "Maya" },
      { id: B, display_name: "friend" },
    ]);
  });

  it("are readable and editable only by their owner", async () => {
    await as(A);
    expect(await count("select * from public.profiles")).toBe(1);
    await db.query("update public.profiles set theme = 'plum' where id = $1", [A]);
    const changed = await db.query("update public.profiles set theme = 'plum' where id = $1", [B]);
    expect(changed.affectedRows).toBe(0);
    await asAdmin();
    const themes = (await db.query<{ theme: string }>("select theme from public.profiles order by id")).rows.map((r) => r.theme);
    expect(themes).toEqual(["plum", "cream"]);
  });

  it("reject values the app never produces", async () => {
    await as(A);
    await expect(db.query("update public.profiles set theme = 'neon' where id = $1", [A])).rejects.toThrow(/check constraint/);
    await expect(db.query("update public.profiles set bedtime = '25:00' where id = $1", [A])).rejects.toThrow(/check constraint/);
  });
});

describe("row level security", () => {
  it("fills user_id from the session", async () => {
    await as(A);
    await db.query(
      "insert into public.activity_logs (id, category, type, date, minutes, xp) values ('log-1', 'guitar', 'guitar', '2026-12-21', 18, 18)",
    );
    expect(await count("select * from public.activity_logs where user_id = $1", [A])).toBe(1);
  });

  it("hides other people's rows", async () => {
    await as(B);
    expect(await count("select * from public.activity_logs")).toBe(0);
    const upd = await db.query("update public.activity_logs set xp = 999 where id = 'log-1'");
    expect(upd.affectedRows).toBe(0);
    const del = await db.query("delete from public.activity_logs where id = 'log-1'");
    expect(del.affectedRows).toBe(0);
    await as(A);
    expect(await count("select * from public.activity_logs where xp = 18")).toBe(1);
  });

  it("refuses rows written for someone else", async () => {
    await as(B);
    await expect(
      db.query(
        "insert into public.activity_logs (user_id, id, category, type, date, xp) values ($1, 'sneaky', 'code', 'coding', '2026-12-21', 5)",
        [A],
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("lets two people use the same device-made id", async () => {
    await as(B);
    await db.query(
      "insert into public.activity_logs (id, category, type, date, minutes, xp) values ('log-1', 'code', 'coding', '2026-12-21', 30, 30)",
    );
    expect(await count("select * from public.activity_logs")).toBe(1);
  });

  it("supports the upsert the app sends", async () => {
    await as(A);
    const upsert = `insert into public.songs (id, title, status, progress) values ('s1', 'Blackbird', 'learning', $1)
      on conflict (user_id, id) do update set progress = excluded.progress`;
    await db.query(upsert, [35]);
    await db.query(upsert, [50]);
    const rows = (await db.query<{ progress: number; updated_at: string }>("select progress, updated_at from public.songs")).rows;
    expect(rows).toHaveLength(1);
    expect(rows[0].progress).toBe(50);
  });

  it("shuts anonymous requests out entirely", async () => {
    await as("anon");
    await expect(db.query("select * from public.activity_logs")).rejects.toThrow(/permission denied/);
    await expect(db.query("select * from public.profiles")).rejects.toThrow(/permission denied/);
  });

  it("covers every table in the public schema", async () => {
    await asAdmin();
    const rows = (
      await db.query<{ relname: string; rls: boolean; policies: number }>(`
        select c.relname, c.relrowsecurity as rls, (select count(*)::int from pg_policies p where p.tablename = c.relname) as policies
        from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' order by c.relname`)
    ).rows;
    expect(rows.length).toBe(14);
    for (const r of rows) {
      expect(r.rls, r.relname).toBe(true);
      expect(r.policies, r.relname).toBeGreaterThanOrEqual(3);
    }
  });

  it("removes everything when an account is deleted", async () => {
    await asAdmin();
    await db.query("delete from auth.users where id = $1", [A]);
    expect(await count("select * from public.activity_logs where user_id = $1", [A])).toBe(0);
    expect(await count("select * from public.profiles where id = $1", [A])).toBe(0);
    expect(await count("select * from public.activity_logs where user_id = $1", [B])).toBe(1);
  });
});
