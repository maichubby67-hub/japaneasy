import { describe, expect, it } from "vitest";
import { gradeSubmission, isCorrect, normalizeAnswer } from "./grading";
import type { Question } from "./types";

const fill: Question = {
  id: "f",
  kind: "fill",
  prompt: "",
  acceptedAnswers: ["せんせい", "先生"],
};
const choice: Question = {
  id: "c",
  kind: "choice",
  prompt: "",
  choices: ["は", "が"],
  correctIndex: 0,
};

describe("normalizeAnswer", () => {
  it("trims and drops trailing punctuation", () => {
    expect(normalizeAnswer("  せんせい。 ")).toBe("せんせい");
  });
  it("converts romaji and full-width letters to kana", () => {
    expect(normalizeAnswer("sensei")).toBe("せんせい");
    expect(normalizeAnswer("ｓｅｎｓｅｉ")).toBe("せんせい");
  });
});

describe("isCorrect", () => {
  it("accepts any listed answer", () => {
    expect(isCorrect(fill, "先生")).toBe(true);
    expect(isCorrect(fill, "Sensei")).toBe(true);
    expect(isCorrect(fill, "がくせい")).toBe(false);
  });
  it("grades choices by index and treats blanks as wrong", () => {
    expect(isCorrect(choice, 0)).toBe(true);
    expect(isCorrect(choice, 1)).toBe(false);
    expect(isCorrect(choice, null)).toBe(false);
  });
});

describe("gradeSubmission", () => {
  it("returns score and correct answers", () => {
    const r = gradeSubmission([fill, choice], { f: "sensei", c: 1 });
    expect(r.score).toBe(1);
    expect(r.maxScore).toBe(2);
    expect(r.perQuestion[1]).toEqual({
      id: "c",
      correct: false,
      correctAnswer: "は",
    });
  });
});
