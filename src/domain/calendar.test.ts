import { describe, expect, it } from "vitest";
import { addDays, dayMonth, dayOf, deadlineTone, startOfDay, weekOf } from "./calendar";

describe("calendar days", () => {
  it("uses the Vietnam day, not the UTC day", () => {
    expect(dayOf("2026-12-25T16:59:59Z")).toBe("2026-12-25");
    expect(dayOf("2026-12-25T17:00:00Z")).toBe("2026-12-26");
    expect(new Date(startOfDay("2026-12-26")).toISOString()).toBe("2026-12-25T17:00:00.000Z");
  });
  it("runs Monday to Sunday, also across a year end", () => {
    const week = weekOf("2026-12-31");
    expect(week[0]).toBe("2026-12-28");
    expect(week[6]).toBe("2027-01-03");
    expect(weekOf("2027-01-03")).toEqual(week);
    expect(weekOf("2026-12-28")).toEqual(week);
  });
  it("adds days and formats them", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(dayMonth("2026-12-05")).toBe("05/12");
  });
});

describe("deadline colors", () => {
  const now = new Date("2026-12-26T10:00:00Z");
  it("is complete once everyone submitted, even after the deadline", () => {
    expect(deadlineTone({ dueAt: "2026-12-20T10:00:00Z", recipients: 3, submitted: 3 }, now)).toBe("complete");
  });
  it("is overdue only after the deadline with someone missing", () => {
    expect(deadlineTone({ dueAt: "2026-12-20T10:00:00Z", recipients: 3, submitted: 2 }, now)).toBe("overdue");
    expect(deadlineTone({ dueAt: "2026-12-27T10:00:00Z", recipients: 3, submitted: 2 }, now)).toBe("due");
    expect(deadlineTone({ dueAt: "2026-12-27T10:00:00Z", recipients: 0, submitted: 0 }, now)).toBe("due");
  });
});
