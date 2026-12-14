import { describe, expect, it } from "vitest";
import { N4_FIRST_LESSON, N4_LAST_LESSON } from "@/constants/app";
import { validateLesson } from "@/domain/content";
import { LESSONS } from "./index";

describe.each(Object.values(LESSONS))("lesson $lesson content", (content) => {
  it("passes validation", () => {
    expect(validateLesson(content)).toEqual([]);
  });
  it("is keyed by its own lesson number", () => {
    expect(LESSONS[content.lesson]).toBe(content);
  });
});

describe("N4 coverage", () => {
  it("has content for every N4 lesson", () => {
    const missing: number[] = [];
    for (let n = N4_FIRST_LESSON; n <= N4_LAST_LESSON; n++) {
      if (!LESSONS[n]) missing.push(n);
    }
    expect(missing).toEqual([]);
  });
});
