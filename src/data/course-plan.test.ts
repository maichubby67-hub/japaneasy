import { describe, expect, it } from "vitest";
import { N4_LAST_LESSON, N5_FIRST_LESSON } from "@/constants/app";
import { lessonSummary } from "./course-plan";

/** Longer than this fills more than three lines of a calendar column. */
const LONGEST_SUMMARY = 60;

describe("lessonSummary", () => {
  it("has a short summary for every lesson of N5 and N4", () => {
    for (let lesson = N5_FIRST_LESSON; lesson <= N4_LAST_LESSON; lesson++) {
      const summary = lessonSummary(lesson);
      expect(summary, `lesson ${lesson}`).toBeTruthy();
      expect(summary!.length, `lesson ${lesson}`).toBeLessThanOrEqual(LONGEST_SUMMARY);
    }
  });
  it("has none outside the course", () => {
    expect(lessonSummary(N4_LAST_LESSON + 1)).toBeNull();
  });
});
