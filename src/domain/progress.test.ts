import { describe, expect, it } from "vitest";
import {
  accuracyPercent,
  completionPercent,
  courseProgressPercent,
  isLessonCompleted,
  lessonsTaught,
  nextDeadline,
  summarizeWork,
  toIsoDate,
  workAccuracyPercent,
  workProgress,
} from "./progress";
import type { ClassSession, Homework } from "./types";

const schedule: ClassSession[] = [
  { lesson: 1, session: 1, date: "2026-12-01" },
  { lesson: 1, session: 2, date: "2026-12-04" },
  { lesson: 2, session: 1, date: "2026-12-08" },
  { lesson: 2, session: 2, date: "2026-12-11" },
  { lesson: 3, session: 1, date: "2026-12-15" },
  { lesson: 3, session: 2, date: "2026-12-18" },
];

const hw = (id: string, lesson: number, dueDate: string): Homework => ({
  id,
  lesson,
  title: id,
  dueDate,
  questionIds: [],
});

describe("course progress (schedule-based)", () => {
  it("counts a lesson only when both sessions have taken place", () => {
    expect(lessonsTaught(schedule, "2026-12-15", "N5")).toEqual([1, 2]);
    expect(lessonsTaught(schedule, "2026-12-18", "N5")).toEqual([1, 2, 3]);
  });
  it("divides by 25 lessons for N5", () => {
    expect(courseProgressPercent(schedule, "2026-12-11", "N5")).toBe(8);
    expect(courseProgressPercent(schedule, "2026-11-30", "N5")).toBe(0);
  });
  it("ignores N5 lessons for N4", () => {
    expect(courseProgressPercent(schedule, "2026-12-31", "N4")).toBe(0);
  });
});

describe("lesson completion", () => {
  const homeworks = [hw("a", 1, "2026-12-05"), hw("b", 1, "2026-12-06")];
  it("needs every assigned homework submitted", () => {
    expect(isLessonCompleted(1, homeworks, new Set(["a"]))).toBe(false);
    expect(isLessonCompleted(1, homeworks, new Set(["a", "b"]))).toBe(true);
  });
  it("is false when nothing is assigned", () => {
    expect(isLessonCompleted(2, homeworks, new Set())).toBe(false);
  });
});

describe("accuracy", () => {
  it("sums scores over max scores", () => {
    expect(
      accuracyPercent([
        { homeworkId: "a", score: 3, maxScore: 4 },
        { homeworkId: "b", score: 1, maxScore: 4 },
      ]),
    ).toBe(50);
  });
  it("is null with no attempts", () => {
    expect(accuracyPercent([])).toBeNull();
  });
});

describe("next deadline", () => {
  const homeworks = [
    hw("old", 1, "2026-12-01"),
    hw("soon", 2, "2026-12-16"),
    hw("later", 3, "2026-12-20"),
  ];
  it("picks the nearest upcoming unsubmitted homework", () => {
    expect(nextDeadline(homeworks, "2026-12-14", new Set())?.id).toBe("soon");
    expect(nextDeadline(homeworks, "2026-12-14", new Set(["soon"]))?.id).toBe(
      "later",
    );
  });
  it("includes homework due today", () => {
    expect(nextDeadline(homeworks, "2026-12-16", new Set())?.id).toBe("soon");
  });
});

describe("toIsoDate", () => {
  it("uses the local calendar date", () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});

describe("one homework", () => {
  const submitted = workProgress({ total: 4, attempt: { answered: 4, correct: 3, completed: true }, draft: null });
  const working = workProgress({ total: 4, attempt: null, draft: { a: 0, b: "", c: null } });
  const idle = workProgress({ total: 4, attempt: null, draft: null });

  it("counts choice index 0 as answered and blanks as not", () => {
    expect([submitted.status, working.status, idle.status]).toEqual(["submitted", "working", "not_started"]);
    expect([submitted, working, idle].map(completionPercent)).toEqual([100, 25, 0]);
  });
  it("shows no accuracy before anything is graded", () => {
    expect([submitted, working, idle].map(workAccuracyPercent)).toEqual([75, null, null]);
  });
  it("counts every filled box of a workbook question", () => {
    expect(workProgress({ total: 6, attempt: null, draft: { a: ["x", "", "y"], b: ["", ""] } }).answered).toBe(2);
  });
  it("is still being worked on, with a score, after only some exercises are submitted", () => {
    const partial = workProgress({ total: 10, attempt: { answered: 4, correct: 3, completed: false }, draft: { z: 1 } });
    expect(partial).toEqual({ status: "working", total: 10, answered: 4, correct: 3 });
    expect([completionPercent(partial), workAccuracyPercent(partial)]).toEqual([40, 75]);
  });
  it("divides accuracy by answered questions only", () => {
    expect(workAccuracyPercent({ answered: 2, correct: 1 })).toBe(50);
  });
  it("sums the class", () => {
    expect(summarizeWork([submitted, working, idle])).toEqual({
      assigned: 3,
      submitted: 1,
      missing: 2,
      submittedPercent: 33,
      completionPercent: 42,
      accuracyPercent: 75,
    });
    expect(summarizeWork([]).accuracyPercent).toBeNull();
  });
});
