import { describe, expect, it } from "vitest";
import { addDays } from "./calendar";
import {
  dayMarks,
  petalsFor,
  findRestorable,
  milestonesFor,
  restreaksLeft,
  streakEndingOn,
  submissionReward,
  tierFor,
  type StudyDay,
} from "./rewards";

const TODAY = "2026-12-26";
const opened = (...days: string[]): StudyDay[] => days.map((day) => ({ day, restoredOn: null }));
const run = (last: string, length: number) =>
  opened(...Array.from({ length }, (_, i) => addDays(last, -i)));
const restored = (day: string, restoredOn: string): StudyDay => ({ day, restoredOn });

describe("streak", () => {
  it("counts consecutive opened days across a year boundary", () => {
    expect(streakEndingOn(run("2027-01-03", 5), "2027-01-03")).toEqual({
      days: 5,
      startedOn: "2026-12-30",
      lastDay: "2027-01-03",
    });
  });
  it("is null when the app was not opened that day", () => {
    expect(streakEndingOn(run("2026-12-25", 3), TODAY)).toBeNull();
    expect(streakEndingOn([restored(TODAY, "2026-12-27")], TODAY)).toBeNull();
  });
  it("restarts after a missed day", () => {
    expect(streakEndingOn([...run("2026-12-24", 9), ...opened(TODAY)], TODAY)?.days).toBe(1);
  });
  it("continues over a restored day without counting it", () => {
    const history = [...run("2026-12-24", 9), restored("2026-12-25", TODAY), ...opened(TODAY)];
    expect(streakEndingOn(history, TODAY)).toMatchObject({ days: 10, startedOn: "2026-12-16" });
  });
});

describe("restreak", () => {
  it("offers the gap just before today", () => {
    expect(findRestorable([...run("2026-12-23", 13), ...opened(TODAY)], TODAY)).toEqual({
      streakDays: 13,
      missedDays: ["2026-12-24", "2026-12-25"],
    });
  });
  it("saves up to four days a month and no more", () => {
    const back = opened(TODAY);
    expect(findRestorable([...run("2026-12-21", 3), ...back], TODAY)?.missedDays).toHaveLength(4);
    expect(findRestorable([...run("2026-12-20", 3), ...back], TODAY)).toBeNull();
  });
  it("needs a chance for every missed day", () => {
    const used = [restored("2026-12-10", "2026-12-11"), restored("2026-12-12", "2026-12-13"), restored("2026-12-14", "2026-12-15")];
    const history = [...used, ...run("2026-12-23", 3), ...opened(TODAY)];
    expect(restreaksLeft(history, TODAY)).toBe(1);
    expect(findRestorable(history, TODAY)).toBeNull();
  });
  it("charges the month in which the chance is used", () => {
    const history = [restored("2026-12-31", "2027-01-01")];
    expect(restreaksLeft(history, "2026-12-31")).toBe(4);
    expect(restreaksLeft(history, "2027-01-01")).toBe(3);
    expect(restreaksLeft(history, "2027-02-01")).toBe(4);
  });
  it("is over once the return day has passed", () => {
    expect(findRestorable([...run("2026-12-23", 3), ...opened("2026-12-25", TODAY)], TODAY)).toBeNull();
  });
  it("offers nothing without a gap, an earlier streak, or a visit today", () => {
    expect(findRestorable(run(TODAY, 5), TODAY)).toBeNull();
    expect(findRestorable(opened(TODAY), TODAY)).toBeNull();
    expect(findRestorable(run("2026-12-24", 5), TODAY)).toBeNull();
  });
});

describe("tiers and milestones", () => {
  it.each([
    [1, 1],
    [7, 1],
    [13, 1],
    [14, 2],
    [29, 2],
    [30, 4],
    [59, 4],
    [60, 8],
    [200, 8],
  ])("streak of %i days multiplies by %i", (days, multiplier) => {
    expect(tierFor(days).multiplier).toBe(multiplier);
  });
  it("lists passed milestones with keys tied to this streak", () => {
    const keys = milestonesFor({ days: 15, startedOn: "2026-12-12", lastDay: TODAY });
    expect(keys.map((m) => [m.sourceKey, m.bonus])).toEqual([
      ["milestone:7:2026-12-12", 50],
      ["milestone:14:2026-12-12", 100],
    ]);
  });
});

describe("submission coins", () => {
  it("adds accuracy and on-time coins, then multiplies", () => {
    expect(submissionReward({ score: 8, maxScore: 10, onTime: true, streakDays: 14 })).toEqual({
      submitted: 10,
      accurate: 5,
      onTime: 5,
      multiplier: 2,
      total: 40,
    });
  });
  it("still pays a late, mostly wrong submission", () => {
    expect(submissionReward({ score: 7, maxScore: 10, onTime: false, streakDays: 3 }).total).toBe(10);
    expect(submissionReward({ score: 0, maxScore: 0, onTime: false, streakDays: 1 }).total).toBe(10);
  });
});

describe("study calendar", () => {
  const history = [
    { day: "2026-12-22", restoredOn: null },
    { day: "2026-12-23", restoredOn: "2026-12-24" },
  ];
  const markOf = dayMarks(history, "2026-12-26");
  it("marks opened, saved and missed days", () => {
    expect(["2026-12-22", "2026-12-23", "2026-12-24"].map(markOf)).toEqual(["studied", "restored", "missed"]);
  });
  it("counts today and leaves days outside the history blank", () => {
    expect(["2026-12-26", "2026-12-21", "2026-12-27"].map(markOf)).toEqual(["studied", null, null]);
  });
  it("opens one more petal per tier", () => {
    expect([1, 7, 14, 30, 60].map(petalsFor)).toEqual([1, 2, 3, 4, 5]);
  });
});
