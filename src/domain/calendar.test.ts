import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  dayMonth,
  dayOf,
  deadlineTone,
  monthOfWeek,
  nearestDeadlineSearch,
  nextSessionDay,
  startOfDay,
  weekOf,
  weeksOfMonth,
} from "./calendar";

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

describe("months", () => {
  it("lists every week that touches the month", () => {
    const weeks = weeksOfMonth("2026-12");
    expect(weeks.map((w) => w[0])).toEqual(["2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"]);
    // February 2027 starts on a Monday and is exactly four weeks long.
    expect(weeksOfMonth("2027-02")).toHaveLength(4);
  });
  it("moves across a year end and names a week by most of its days", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(monthOfWeek(weekOf("2026-12-31"))).toBe("2026-12");
    expect(monthOfWeek(weekOf("2026-12-01"))).toBe("2026-12");
  });
});

describe("homework deadlines", () => {
  const today = "2026-12-26";
  it("looks ahead from today this week, from Monday later, and inside a past week", () => {
    expect(nearestDeadlineSearch(weekOf(today), today)).toEqual({ from: today, to: null, pick: "first" });
    expect(nearestDeadlineSearch(weekOf("2027-01-06"), today)).toEqual({ from: "2027-01-04", to: null, pick: "first" });
    expect(nearestDeadlineSearch(weekOf("2026-12-16"), today)).toEqual({
      from: "2026-12-14",
      to: "2026-12-20",
      pick: "last",
    });
  });
  it("is due at the next session of the same class", () => {
    const sessions = [
      { classId: "a", teachDate: "2026-12-29" },
      { classId: "a", teachDate: "2026-12-24" },
      { classId: "b", teachDate: "2026-12-23" },
      { classId: "a", teachDate: "2026-12-22" },
    ];
    expect(nextSessionDay(sessions, "a", "2026-12-22")).toBe("2026-12-24");
    expect(nextSessionDay(sessions, "a", "2026-12-29")).toBeNull();
  });
});
