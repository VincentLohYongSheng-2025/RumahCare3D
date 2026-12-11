import { describe, expect, it } from "vitest";
import { localDay, nextDue, roomStatus, taskStatus, type Task } from "./model";

const beforeMidnight = new Date("2026-12-11T15:59:59Z");
const afterMidnight = new Date("2026-12-11T16:00:00Z");
const due = "2026-12-11T04:00:00Z";

function task(dueAt: string, active = true): Task {
  return {
    id: dueAt,
    room_id: "room",
    title: "Test chore",
    due_at: dueAt,
    active,
    assigned_user_id: null,
    interval_days: 7,
    estimated_minutes: 10,
  };
}

describe("calendar status in Kuala Lumpur", () => {
  it("switches from due today to overdue at Kuala Lumpur midnight", () => {
    expect(localDay(afterMidnight)).toBe("2026-12-12");
    expect(taskStatus(due, beforeMidnight)).toBe("today");
    expect(taskStatus(due, afterMidnight)).toBe("overdue");
  });

  it("uses the most urgent active task and treats empty rooms as on track", () => {
    const future = task("2026-12-13T04:00:00Z");
    const yesterday = task("2026-12-10T04:00:00Z");
    expect(roomStatus([future, task(due)], beforeMidnight)).toBe("today");
    expect(roomStatus([future, task(due), yesterday], beforeMidnight)).toBe(
      "overdue",
    );
    expect(
      roomStatus([future, { ...yesterday, active: false }], beforeMidnight),
    ).toBe("clear");
    expect(roomStatus([], beforeMidnight)).toBe("clear");
  });
});

describe("recurrence", () => {
  it("schedules relative to completion time in UTC", () => {
    expect(nextDue(afterMidnight, 7)).toBe("2026-12-18T16:00:00.000Z");
  });

  it.each([0, -1, 1.5, 3651, NaN])("rejects %s days", (interval) => {
    expect(() => nextDue(afterMidnight, interval)).toThrow(RangeError);
  });
});
