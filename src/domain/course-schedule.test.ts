import { describe, expect, it } from "vitest";
import { courseSteps, nextStepIndex, planSchedule, stepKey, type CourseStep, type StoredStep } from "./course-schedule";

const session = (lesson: number, sessionNo: number): CourseStep => ({ kind: "session", lesson, sessionNo });
const stored = (step: CourseStep, day: string, planned = true): StoredStep => ({ step, day, planned });
const MON_WED = new Set([0, 2]);
const TODAY = "2026-12-28"; // a Monday

describe("courseSteps", () => {
  it("follows the N4 plan: a review every five lessons, exams after 40 and 50", () => {
    const keys = courseSteps("N4").map(stepKey);
    expect(keys).toHaveLength(57);
    expect(keys.slice(8, 12)).toEqual(["session/30/1", "session/30/2", "review/30", "session/31/1"]);
    expect(keys.slice(32, 35)).toEqual(["review/40", "exam/40", "session/41/1"]);
    expect(keys.slice(-2)).toEqual(["review/50", "exam/50"]);
  });
  it("follows the N5 plan: reviews, no exam", () => {
    const steps = courseSteps("N5");
    expect(steps).toHaveLength(55);
    expect(steps.at(-1)).toEqual({ kind: "review", firstLesson: 21, lastLesson: 25 });
  });
});

describe("nextStepIndex", () => {
  const steps = courseSteps("N4");
  it("starts at the beginning of an empty calendar", () => {
    expect(nextStepIndex(steps, [])).toBe(0);
  });
  it("goes on after the last step, whatever is missing before it", () => {
    expect(steps[nextStepIndex(steps, [stored(session(28, 2), TODAY), stored(session(29, 1), "2026-12-30")])]).toEqual(
      session(29, 2),
    );
  });
});

describe("planSchedule", () => {
  const plan = (steps: CourseStep[], from: string, rows: StoredStep[] = []) =>
    planSchedule({ steps, weekdays: MON_WED, from, today: TODAY, stored: rows }).map((p) => [
      stepKey(p.step),
      p.day,
      p.change,
    ]);

  it("uses only class days", () => {
    expect(plan([session(29, 2), session(30, 1), session(30, 2)], "2026-12-31")).toEqual([
      ["session/29/2", "2027-01-04", "add"],
      ["session/30/1", "2027-01-06", "add"],
      ["session/30/2", "2027-01-11", "add"],
    ]);
  });
  it("leaves the day of a session outside the plan alone", () => {
    expect(plan([session(29, 2)], "2026-12-30", [stored(session(29, 1), "2026-12-30")])).toEqual([
      ["session/29/2", "2027-01-04", "add"],
    ]);
  });
  it("moves what is on the calendar and says what stays", () => {
    const rows = [stored(session(29, 1), "2026-12-30"), stored(session(29, 2), "2027-01-01")];
    expect(plan([session(29, 1), session(29, 2)], "2026-12-30", rows)).toEqual([
      ["session/29/1", "2026-12-30", "keep"],
      ["session/29/2", "2027-01-04", "move"],
    ]);
  });
  it("never moves a session that is over or cancelled", () => {
    const rows = [stored(session(28, 1), "2026-12-23"), stored(session(28, 2), "2027-01-04", false)];
    expect(plan([session(28, 1), session(28, 2), session(29, 1)], "2027-01-04", rows)).toEqual([
      ["session/29/1", "2027-01-06", "add"],
    ]);
  });
  it("plans nothing without class days", () => {
    expect(planSchedule({ steps: [session(1, 1)], weekdays: new Set(), from: TODAY, today: TODAY, stored: [] })).toEqual([]);
  });
});
