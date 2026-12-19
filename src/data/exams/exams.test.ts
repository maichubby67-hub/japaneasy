import { describe, expect, it } from "vitest";
import { validateExam } from "@/domain/exams";
import { EXAMS, findExam } from "./index";

describe.each(EXAMS.map((e) => [e.id, e] as const))("exam %s", (_id, exam) => {
  it("passes validation", () => {
    expect(validateExam(exam)).toEqual([]);
  });
});

describe("exam registry", () => {
  it("numbers exams 1..n in order with unique ids", () => {
    expect(EXAMS.map((e) => e.number)).toEqual(EXAMS.map((_, i) => i + 1));
    expect(new Set(EXAMS.map((e) => e.id)).size).toBe(EXAMS.length);
  });

  it("finds exams by id", () => {
    expect(findExam("de-1")?.number).toBe(1);
    expect(findExam("missing")).toBeUndefined();
  });
});
