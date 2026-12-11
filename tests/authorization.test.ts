import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-000000000001";
const housemate = "00000000-0000-4000-8000-000000000002";
const outsider = "00000000-0000-4000-8000-000000000003";
const db = new PGlite();
let home: { id: string; code: string };
let other: { id: string; code: string };
let overdue: { id: string; due_at: Date; interval_days: number };
let future: { id: string; due_at: Date };

async function asUser(
  user: string,
  role: "anon" | "authenticated" = "authenticated",
) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
    user,
  ]);
  await db.exec(`set role ${role}`);
}

async function create(name: string, displayName: string) {
  const result = await db.query<{ house: typeof home }>(
    "select public.create_household($1, $2) house",
    [name, displayName],
  );
  return result.rows[0]!.house;
}

beforeAll(async () => {
  // Minimal local equivalents of the Supabase roles and auth.uid() boundary.
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    grant usage on schema auth to anon, authenticated;
  `);
  for (const user of [owner, housemate, outsider]) {
    await db.query("insert into auth.users values ($1)", [user]);
  }
  const migrations = new URL("../supabase/migrations/", import.meta.url);
  for (const name of readdirSync(migrations)
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await db.exec(readFileSync(new URL(name, migrations), "utf8"));
  }
  await asUser(owner);
  home = await create("First household", "Maya");
  const tasks = await db.query<typeof overdue>(
    "select id, due_at, interval_days from public.tasks where title = 'Scrub the shower'",
  );
  overdue = tasks.rows[0]!;
  const later = await db.query<typeof future>(
    "select id, due_at from public.tasks where title = 'Change bed sheets'",
  );
  future = later.rows[0]!;
  await asUser(housemate);
  await db.query("select public.join_household($1, $2)", [home.code, "Adam"]);
  await asUser(outsider);
  other = await create("Second household", "Jo");
});

afterAll(() => db.close());

describe("household authorization against the migration", () => {
  it("denies anonymous reads and commands", async () => {
    await asUser("", "anon");
    await expect(db.query("select id from public.tasks")).rejects.toMatchObject(
      { code: "42501" },
    );
    await expect(
      db.query("select public.create_household('A', 'B')"),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("lets members see their household and their housemate’s display name", async () => {
    await asUser(housemate);
    expect((await db.query("select id from public.households")).rows).toEqual([
      { id: home.id },
    ]);
    expect(
      (
        await db.query(
          "select display_name from public.profiles order by display_name",
        )
      ).rows,
    ).toEqual([{ display_name: "Adam" }, { display_name: "Maya" }]);
    expect((await db.query("select id from public.rooms")).rows).toHaveLength(
      4,
    );
    const update = await db.query(
      "update public.profiles set display_name = 'Changed' where user_id = $1 returning user_id",
      [owner],
    );
    expect(update.rows).toHaveLength(0);
  });

  it("denies direct writes, forged completion actors, and membership role changes", async () => {
    await asUser(housemate);
    await expect(
      db.query("update public.tasks set active = false where id = $1", [
        overdue.id,
      ]),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      db.query(
        "update public.household_members set role = 'owner' where user_id = $1",
        [housemate],
      ),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      db.query(
        "insert into public.task_completions (completed_by) values ($1)",
        [owner],
      ),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("rejects future tasks and keeps their prior due date", async () => {
    await asUser(housemate);
    await expect(
      db.query("select public.complete_task($1,$2,$3)", [
        home.id,
        future.id,
        future.due_at.toISOString(),
      ]),
    ).rejects.toMatchObject({ code: "22023" });
    expect(
      (
        await db.query("select due_at from public.tasks where id = $1", [
          future.id,
        ])
      ).rows,
    ).toEqual([{ due_at: future.due_at }]);
  });

  it("records one event using the session actor and advances the due date from completion time", async () => {
    await asUser(housemate);
    const args = [home.id, overdue.id, overdue.due_at.toISOString()];
    const first = await db.query(
      "select public.complete_task($1,$2,$3) id",
      args,
    );
    const retry = await db.query(
      "select public.complete_task($1,$2,$3) id",
      args,
    );
    expect(first.rows).toEqual(retry.rows);
    const events = (
      await db.query<{ completed_by: string; completed_at: Date }>(
        "select completed_at,completed_by from public.task_completions where task_id = $1",
        [overdue.id],
      )
    ).rows;
    expect(events).toHaveLength(1);
    expect(events[0]!.completed_by).toBe(housemate);
    const task = (
      await db.query<{ due_at: Date }>(
        "select due_at from public.tasks where id = $1",
        [overdue.id],
      )
    ).rows[0]!;
    expect(task.due_at.getTime() - events[0]!.completed_at.getTime()).toBe(
      overdue.interval_days * 86_400_000,
    );
  });

  it("keeps another household’s tasks and history invisible and denies its completion command", async () => {
    await asUser(outsider);
    expect((await db.query("select id from public.households")).rows).toEqual([
      { id: other.id },
    ]);
    expect(
      (
        await db.query("select id from public.tasks where id = $1", [
          overdue.id,
        ])
      ).rows,
    ).toHaveLength(0);
    expect(
      (
        await db.query(
          "select id from public.task_completions where household_id = $1",
          [home.id],
        )
      ).rows,
    ).toHaveLength(0);
    await expect(
      db.query("select public.complete_task($1,$2,$3)", [
        home.id,
        overdue.id,
        overdue.due_at.toISOString(),
      ]),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      db.query("select public.complete_task($1,$2,$3)", [
        other.id,
        overdue.id,
        overdue.due_at.toISOString(),
      ]),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("keeps invite storage private and rejects unrecognized invite codes", async () => {
    await asUser(outsider);
    await expect(
      db.query("select token from rumah_private.invites"),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      db.query("select public.join_household($1, 'Jo')", [
        "00000000-0000-4000-8000-000000000099",
      ]),
    ).rejects.toMatchObject({ code: "22023" });
  });
});
