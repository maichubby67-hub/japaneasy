import { describe, expect, it } from "vitest";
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
