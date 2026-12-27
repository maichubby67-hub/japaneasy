import { describe, expect, it } from "vitest";
import {
  answerText,
  buildExamResult,
  ExamResultSchema,
  latestResult,
  parseStoredResults,
  reassignResults,
  parseStoredUsername,
  scoreOnScale,
  validateExam,
  wrongAnswers,
  type Exam,
  type ExamResult,
} from "./exams";

const EXAM: Exam = {
  id: "de-9",
  number: 9,
  title: "Đề 9",
  questions: [
    { id: "de-9-q1", kind: "choice", prompt: "1", choices: ["a", "b", "c"], correctIndex: 2 },
    { id: "de-9-q2", kind: "fill", prompt: "2", acceptedAnswers: ["ねこ"] },
    { id: "de-9-q3", kind: "fill", prompt: "3", acceptedAnswers: ["いぬ"] },
  ],
};

const NOW = new Date("2026-12-19T10:00:00.000Z");

describe("buildExamResult", () => {
  it("grades in the browser and stamps the submission", () => {
    const r = buildExamResult(EXAM, "lan", { "de-9-q1": 2, "de-9-q2": "neko", "de-9-q3": "" }, NOW);
    expect(r).toMatchObject({ username: "lan", examId: "de-9", score: 2, maxScore: 3 });
    expect(r.submittedAt).toBe(NOW.toISOString());
    expect(ExamResultSchema.safeParse(r).success).toBe(true);
  });
});

describe("scoreOnScale", () => {
  it("converts to the 10-point scale with one decimal", () => {
    expect(scoreOnScale(8, 10)).toBe(8);
    expect(scoreOnScale(2, 3)).toBe(6.7);
    expect(scoreOnScale(0, 10)).toBe(0);
    expect(scoreOnScale(0, 0)).toBe(0);
  });
});

describe("wrongAnswers", () => {
  it("lists wrong and blank questions in order with the key", () => {
    const wrong = wrongAnswers(EXAM, { "de-9-q1": 0, "de-9-q2": "ねこ" });
    expect(wrong.map((w) => [w.number, w.given, w.correct])).toEqual([
      [1, "a", "c"],
      [3, null, "いぬ"],
    ]);
  });
});

describe("answerText", () => {
  it("shows the chosen option text or null for blanks", () => {
    expect(answerText(EXAM.questions[0], 1)).toBe("b");
    expect(answerText(EXAM.questions[1], "  ")).toBeNull();
    expect(answerText(EXAM.questions[1], undefined)).toBeNull();
  });
});

describe("latestResult", () => {
  const base = { examId: "de-9", answers: {}, score: 1, maxScore: 3 };
  const results: ExamResult[] = [
    { ...base, username: "lan", submittedAt: "2026-12-18T10:00:00.000Z" },
    { ...base, username: "lan", score: 3, submittedAt: "2026-12-19T10:00:00.000Z" },
    { ...base, username: "minh", score: 0, submittedAt: "2026-12-20T10:00:00.000Z" },
  ];
  it("returns the newest result of that user and exam", () => {
    expect(latestResult(results, "lan", "de-9")?.score).toBe(3);
    expect(latestResult(results, "lan", "de-1")).toBeUndefined();
  });
});

describe("stored data parsing", () => {
  it("drops corrupt or invalid stored results", () => {
    const good = buildExamResult(EXAM, "lan", {}, NOW);
    expect(parseStoredResults(JSON.stringify([good, { bad: true }]))).toEqual([good]);
    expect(parseStoredResults("not json")).toEqual([]);
    expect(parseStoredResults(null)).toEqual([]);
  });

  it("accepts only valid usernames", () => {
    expect(parseStoredUsername(" lan ")).toBe("lan");
    expect(parseStoredUsername("a")).toBeNull();
    expect(parseStoredUsername(null)).toBeNull();
  });
});

describe("validateExam", () => {
  it("flags bad keys and ids", () => {
    const bad: Exam = {
      ...EXAM,
      questions: [
        { id: "x-1", kind: "choice", prompt: "1", choices: ["a"], correctIndex: 3 },
        { id: "de-9-q2", kind: "fill", prompt: "2", acceptedAnswers: [] },
      ],
    };
    expect(validateExam(bad)).toHaveLength(3);
    expect(validateExam(EXAM)).toEqual([]);
  });
});

describe("reassignResults", () => {
  it("moves one name's results and leaves the others alone", () => {
    const own = { username: "lan", examId: "de-1", answers: {}, score: 1, maxScore: 2, submittedAt: "2026-12-18T10:00:00.000Z" };
    const other = { ...own, username: "minh" };
    expect(reassignResults([own, other], "lan", "profile-1")).toEqual([{ ...own, username: "profile-1" }, other]);
  });
});
