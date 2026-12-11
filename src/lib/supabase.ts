import { createClient } from "@supabase/supabase-js";
import type {
  CompleteTask,
  Household,
  LoadHouse,
  Room,
} from "../features/chores/model";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function isProjectUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (
      !parsed.username &&
      !parsed.password &&
      !parsed.search &&
      !parsed.hash &&
      (parsed.protocol === "https:" ||
        (parsed.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)))
    );
  } catch {
    return false;
  }
}

export const cloud =
  url && isProjectUrl(url) && key?.startsWith("sb_publishable_")
    ? createClient(url, key)
    : null;
export const invalidCloudConfig = Boolean((url || key) && !cloud);

function client() {
  if (!cloud)
    throw new Error("Connect a Supabase project to use a shared household.");
  return cloud;
}

export async function listHouseholds(): Promise<Household[]> {
  const response = await client()
    .from("households")
    .select("id,name")
    .order("name");
  if (response.error) throw response.error;
  return response.data;
}

export const loadCloud: LoadHouse = async (id) => {
  const api = client();
  const [rooms, tasks, events] = await Promise.all([
    api
      .from("rooms")
      .select("id,display_name,template_key")
      .eq("household_id", id),
    api
      .from("tasks")
      .select(
        "id,room_id,title,assigned_user_id,estimated_minutes,interval_days,due_at,active",
      )
      .eq("household_id", id)
      .order("due_at"),
    api
      .from("task_completions")
      .select("id,task_id,completed_by,completed_at,occurrence_at")
      .eq("household_id", id)
      .order("completed_at", { ascending: false })
      .limit(50),
  ]);
  if (rooms.error) throw rooms.error;
  if (tasks.error) throw tasks.error;
  if (events.error) throw events.error;
  const ids = [
    ...new Set(
      [
        ...tasks.data.map((task) => task.assigned_user_id),
        ...events.data.map((event) => event.completed_by),
      ].filter(Boolean),
    ),
  ];
  const profiles = ids.length
    ? await api
        .from("profiles")
        .select("user_id,display_name")
        .in("user_id", ids)
    : null;
  if (profiles?.error) throw profiles.error;
  return {
    rooms: rooms.data as Room[],
    tasks: tasks.data,
    completions: events.data,
    names: Object.fromEntries(
      (profiles?.data ?? []).map((row) => [row.user_id, row.display_name]),
    ),
  };
};

export const completeCloud: CompleteTask = async (id, task) => {
  const response = await client().rpc("complete_task", {
    target_house: id,
    target_task: task.id,
    expected_due: task.due_at,
  });
  if (response.error) throw response.error;
};

export async function createHouse(
  houseName: string,
  memberName: string,
): Promise<{ id: string; code: string }> {
  const response = await client().rpc("create_household", {
    house_name: houseName,
    member_name: memberName,
  });
  if (response.error) throw response.error;
  return response.data;
}

export async function joinHouse(
  invite: string,
  memberName: string,
): Promise<string> {
  const response = await client().rpc("join_household", {
    invite_code: invite,
    member_name: memberName,
  });
  if (response.error) throw response.error;
  return response.data;
}

export function message(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  )
    return error.message;
  return "Something went wrong. Please try again.";
}
