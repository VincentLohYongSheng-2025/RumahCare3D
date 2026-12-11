import {
  localDay,
  nextDue,
  roomKeys,
  taskStatus,
  type Snapshot,
  type Task,
} from "../features/chores/model";

export const demoHouse = { id: "demo-house", name: "The Corner House" };
const demoActor = "maya";
const roomNames = ["Kitchen", "Bathroom", "Bedroom", "Living room"];

function seed(): Snapshot {
  const today = new Date(`${localDay(new Date())}T12:00:00+08:00`);
  const task = (
    id: string,
    room: string,
    title: string,
    day: number,
    minutes: number,
    interval: number,
    assignee: string | null,
  ): Task => ({
    id,
    room_id: room,
    title,
    due_at: new Date(today.getTime() + day * 86_400_000).toISOString(),
    estimated_minutes: minutes,
    interval_days: interval,
    assigned_user_id: assignee,
    active: true,
  });
  return {
    rooms: roomKeys.map((key, index) => ({
      id: key,
      display_name: roomNames[index] ?? key,
      template_key: key,
    })),
    names: { maya: "Maya Tan", adam: "Adam Lee" },
    tasks: [
      task("counters", "kitchen", "Wipe kitchen counters", 0, 10, 2, "adam"),
      task("bins", "kitchen", "Take out the recycling", 2, 5, 4, "maya"),
      task("shower", "bathroom", "Scrub the shower", -1, 20, 7, "maya"),
      task("towels", "bathroom", "Replace hand towels", 2, 5, 3, "adam"),
      task("sheets", "bedroom", "Change bed sheets", 3, 15, 7, "adam"),
      task("rug", "living_room", "Vacuum the rug", 2, 15, 7, null),
    ],
    completions: [],
  };
}

function openDemo(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("rumahcare3d-demo", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("house");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact(
  update: (snapshot: Snapshot) => Snapshot,
): Promise<Snapshot> {
  const db = await openDemo();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("house", "readwrite");
      const store = tx.objectStore("house");
      const request = store.get(demoHouse.id);
      let result: Snapshot;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () =>
        reject(tx.error ?? new Error("Browser storage is unavailable."));
      request.onsuccess = () => {
        try {
          result = update(request.result ?? seed());
          store.put(result, demoHouse.id);
        } catch (error) {
          reject(error);
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

export function loadDemo() {
  return transact((snapshot) => snapshot);
}
export async function completeDemo(_houseId: string, task: Task) {
  await transact((snapshot) => {
    const current = snapshot.tasks.find(({ id }) => id === task.id);
    if (
      snapshot.completions.some(
        (event) =>
          event.task_id === task.id && event.occurrence_at === task.due_at,
      )
    )
      return snapshot;
    const now = new Date();
    if (
      !current?.active ||
      current.due_at !== task.due_at ||
      taskStatus(current.due_at, now) === "clear"
    ) {
      throw new Error("This chore is no longer due. Refresh and try again.");
    }
    const event = {
      id: crypto.randomUUID(),
      task_id: task.id,
      completed_by: demoActor,
      completed_at: now.toISOString(),
      occurrence_at: task.due_at,
    };
    return {
      ...snapshot,
      tasks: snapshot.tasks.map((item) =>
        item.id === task.id
          ? {
              ...item,
              active: item.interval_days !== null,
              due_at: item.interval_days
                ? nextDue(now, item.interval_days)
                : item.due_at,
            }
          : item,
      ),
      completions: [event, ...snapshot.completions],
    };
  });
}
