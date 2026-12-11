import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = new URL(process.env.VITE_SUPABASE_URL || "http://127.0.0.1:54321");
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
assert.ok(
  ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname),
  "Use a disposable local Supabase instance.",
);
assert.ok(
  key?.startsWith("sb_publishable_"),
  "Set the local public publishable key in .env.local.",
);

function read({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

async function signInNew(testRun, role, password) {
  const client = createClient(url.href, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const credentials = {
    email: `rumah-${role}-${testRun}@example.com`,
    password,
  };
  read(await client.auth.signUp(credentials));
  const { user } = read(await client.auth.signInWithPassword(credentials));
  assert.ok(user?.id);
  return { client, id: user.id };
}

const run = randomUUID().slice(0, 8);
const pass = `Local-demo!${randomUUID()}`;
const owner = await signInNew(run, "owner", pass);
const member = await signInNew(run, "member", pass);
const outsider = await signInNew(run, "outsider", pass);

const house = read(
  await owner.client.rpc("create_household", {
    house_name: `Corner House ${run}`,
    member_name: "Maya",
  }),
);
assert.equal(
  read(
    await member.client.rpc("join_household", {
      invite_code: house.code,
      member_name: "Adam",
    }),
  ),
  house.id,
);

const other = read(
  await outsider.client.rpc("create_household", {
    house_name: `Other House ${run}`,
    member_name: "Jo",
  }),
);
assert.deepEqual(read(await outsider.client.from("households").select("id")), [
  { id: other.id },
]);
assert.deepEqual(read(await member.client.from("households").select("id")), [
  { id: house.id },
]);
assert.equal(
  read(
    await member.client.from("rooms").select("id").eq("household_id", house.id),
  ).length,
  4,
);

const query = (client) =>
  client
    .from("tasks")
    .select("id,due_at,interval_days")
    .eq("household_id", house.id)
    .eq("title", "Scrub the shower");
const [shower] = read(await query(member.client));
assert.ok(shower);
assert.deepEqual(read(await query(outsider.client)), []);
const args = {
  target_house: house.id,
  target_task: shower.id,
  expected_due: shower.due_at,
};
const duplicates = await Promise.all([
  member.client.rpc("complete_task", args),
  member.client.rpc("complete_task", args),
]);
assert.equal(read(duplicates[0]), read(duplicates[1]));

const history = (client) =>
  client
    .from("task_completions")
    .select("completed_by,completed_at")
    .eq("task_id", shower.id);
const events = read(await history(owner.client));
assert.equal(events.length, 1);
assert.equal(events[0].completed_by, member.id);
const [updated] = read(await query(owner.client));
assert.equal(
  Date.parse(updated.due_at) - Date.parse(events[0].completed_at),
  shower.interval_days * 86_400_000,
);
assert.deepEqual(read(await history(outsider.client)), []);
assert.ok((await outsider.client.rpc("complete_task", args)).error);
assert.ok(
  (
    await outsider.client
      .from("tasks")
      .update({ active: false })
      .eq("id", shower.id)
  ).error,
);

console.log(
  "Local Supabase Auth, invitations, isolation, concurrent completion, and recurrence passed.",
);
