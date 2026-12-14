import { describe, expect, it } from "vitest";
import { validateLesson } from "./content";
import type { LessonContent } from "./types";

const base: LessonContent = {
  lesson: 26,
  grammarPoints: [{ id: "l26-gp1", pattern: "", noteVi: "" }],
  vocab: [],
  exerciseSets: [
    {
      id: "l26-s1",
      session: 1,
      skill: "grammar",
      title: "",
      grammarPointIds: ["l26-gp1"],
      questions: [
        { id: "l26-q1", kind: "choice", prompt: "", choices: ["a", "b"], correctIndex: 1 },
      ],
    },
  ],
};

describe("validateLesson", () => {
  it("accepts a well-formed lesson", () => {
    expect(validateLesson(base)).toEqual([]);
  });
  it("flags bad ids, ranges and references", () => {
    const bad: LessonContent = {
      ...base,
      exerciseSets: [
        {
          ...base.exerciseSets[0],
          grammarPointIds: ["l26-gp9"],
          questions: [
            { id: "q1", kind: "choice", prompt: "", choices: ["a", "a"], correctIndex: 2 },
            { id: "l26-q2", kind: "fill", prompt: "", acceptedAnswers: [] },
            { id: "l26-q2", kind: "fill", prompt: "", acceptedAnswers: ["x"] },
          ],
        },
      ],
    };
    expect(validateLesson(bad)).toEqual([
      "l26-s1 refers to unknown l26-gp9",
      "q1 must start with l26-",
      "q1 correctIndex out of range",
      "q1 has duplicate choices",
      "l26-q2 has no accepted answers",
      "duplicate id l26-q2",
    ]);
  });
  it("rejects lessons outside 1-50", () => {
    expect(validateLesson({ ...base, lesson: 51 })).toContain("lesson 51 is outside 1-50");
  });
});
