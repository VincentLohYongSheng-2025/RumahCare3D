export const timeZone = "Asia/Kuala_Lumpur";
export const roomKeys = [
  "kitchen",
  "bathroom",
  "bedroom",
  "living_room",
] as const;
export type RoomKey = (typeof roomKeys)[number];
export type Status = "overdue" | "today" | "clear";
export const statusLabels: Record<Status, string> = {
  overdue: "Overdue",
  today: "Due today",
  clear: "On track",
};
export type Household = { id: string; name: string };
export type Room = { id: string; display_name: string; template_key: RoomKey };
export type Task = {
  id: string;
  room_id: string;
  title: string;
  assigned_user_id: string | null;
  estimated_minutes: number;
  interval_days: number | null;
  due_at: string;
  active: boolean;
};
export type Completion = {
  id: string;
  task_id: string;
  completed_by: string | null;
  completed_at: string;
  occurrence_at: string;
};
export type Snapshot = {
  rooms: Room[];
  tasks: Task[];
  completions: Completion[];
  names: Record<string, string>;
};
export type LoadHouse = (houseId: string) => Promise<Snapshot>;
export type CompleteTask = (houseId: string, task: Task) => Promise<void>;

const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function localDay(date: Date) {
  const parts = Object.fromEntries(
    calendar.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function taskStatus(dueAt: string, now: Date): Status {
  const due = localDay(new Date(dueAt));
  const today = localDay(now);
  if (due < today) return "overdue";
  return due === today ? "today" : "clear";
}

export function roomStatus(tasks: Task[], now: Date): Status {
  const statuses = tasks
    .filter((task) => task.active)
    .map((task) => taskStatus(task.due_at, now));
  if (statuses.includes("overdue")) return "overdue";
  return statuses.includes("today") ? "today" : "clear";
}

export function nextDue(completedAt: Date, interval: number) {
  if (!Number.isInteger(interval) || interval < 1 || interval > 3650) {
    throw new RangeError("Invalid recurrence interval");
  }
  return new Date(completedAt.getTime() + interval * 86_400_000).toISOString();
}

const date = new Intl.DateTimeFormat("en-MY", {
  timeZone,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTime = new Intl.DateTimeFormat("en-MY", {
  timeZone,
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
export function formatDue(iso: string) {
  return date.format(new Date(iso));
}
export function formatCompletion(iso: string) {
  return dateTime.format(new Date(iso));
}
