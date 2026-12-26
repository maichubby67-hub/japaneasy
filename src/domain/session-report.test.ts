import { describe, expect, it } from "vitest";
import { FREEZE_DELAY_MS } from "@/constants/app";
import { averageScore } from "./progress";
import {
  answerTexts,
  buildHomeworkReport,
  canFreeze,
  boxResults,
  hardQuestions,
  isEnrolledAt,
  sessionCutoff,
  SessionReportSchema,
  splitStored,
  studentWorks,
  topicsToReview,
  type AssignedQuestion,
  type ReportAnswer,
} from "./session-report";

const DUE = "2026-12-24T16:59:00.000Z";
const BEFORE = "2026-12-24T10:00:00.000Z";
const AFTER = "2026-12-24T17:00:00.000Z";

const boxes: AssignedQuestion = {
  id: "q1",
  kind: "workbook",
  exerciseId: "e1",
  points: 2,
  item: {
    id: "i1",
    kind: "blanks",
    prompt: "{私|わたし}は＿＿です。＿＿",
    inline: true,
    blanks: [
      { mode: "exact", keys: ["がくせい", "学生"] },
      { mode: "exact", keys: ["はい"] },
    ],
  },
};
const choice: AssignedQuestion = { id: "q2", kind: "choice", prompt: "x", choices: ["a", "b"], correctIndex: 1 };

const answer = (studentId: string, questionId: string, score: number, maxScore: number, submittedAt = BEFORE): ReportAnswer => ({
  studentId,
  questionId,
  score,
  maxScore,
  submittedAt,
});

const report = (answers: ReportAnswer[], id = "h1") =>
  buildHomeworkReport({
    id,
    title: "BTVN",
    dueAt: DUE,
    cutoff: Date.parse(DUE),
    questions: [boxes, choice],
    topicOf: (q) => (q.kind === "workbook" ? "～です" : null),
    students: [
      { id: "an", name: "An" },
      { id: "binh", name: "Bình" },
      { id: "chi", name: "Chi" },
    ],
    answers,
  });
const noOverride = () => null;

describe("session results", () => {
  const h = report([
    answer("an", "q1", 1, 2),
    answer("an", "q2", 1, 1),
    answer("binh", "q1", 0, 2),
    answer("binh", "q2", 1, 1, AFTER),
  ]);

  it("counts boxes and leaves out what came after the last deadline", () => {
    const works = studentWorks([h], noOverride);
    expect(works.map((s) => [s.id, s.work])).toEqual([
      ["an", { status: "submitted", total: 3, answered: 3, correct: 2 }],
      ["binh", { status: "working", total: 3, answered: 2, correct: 0 }],
      ["chi", { status: "not_started", total: 3, answered: 0, correct: null }],
    ]);
    expect(averageScore(works.map((s) => s.work))).toBe(67);
  });

  it("adds up the homework of one session", () => {
    const [an] = studentWorks([h, report([], "h2")], noOverride);
    expect(an.work).toEqual({ status: "working", total: 6, answered: 3, correct: 2 });
  });

  it("lets the teacher's grade win, but never above what was answered", () => {
    const [an, binh] = studentWorks([h], (_, student) => (student === "an" ? 3 : 9));
    expect(an.work.correct).toBe(3);
    expect(binh.work.correct).toBe(2);
  });

  it("finds hard questions and weak topics", () => {
    expect(hardQuestions([h]).map((q) => [q.id, q.wrongStudents])).toEqual([["q1", 2]]);
    expect(topicsToReview([h])).toEqual([{ topic: "～です", accuracy: 25 }]);
  });

  it("tells which answer box is wrong", () => {
    const exact = (key: string) => ({ mode: "exact" as const, keys: [key] });
    const question: AssignedQuestion = {
      id: "w",
      kind: "workbook",
      exerciseId: "e",
      points: 2,
      item: { id: "w", kind: "blanks", prompt: "（　）（　）", inline: true, blanks: [exact("は"), exact("が")] },
    };
    expect(boxResults(question, ["は", "を"])).toEqual([true, false]);
    expect(boxResults(question, null)).toEqual([false, false]);
  });

  it("survives storage unchanged", () => {
    expect(SessionReportSchema.parse(JSON.parse(JSON.stringify({ homework: [h] })))).toEqual({ homework: [h] });
  });

  it("has no average while nobody finished", () => {
    expect(averageScore(studentWorks([report([])], noOverride).map((s) => s.work))).toBeNull();
  });
});

describe("freezing", () => {
  it("waits for the last deadline and a safety margin", () => {
    const cutoff = sessionCutoff([{ dueAt: BEFORE }, { dueAt: DUE }]);
    expect(cutoff).toBe(Date.parse(DUE));
    expect(canFreeze(cutoff, Date.parse(DUE) + FREEZE_DELAY_MS - 1)).toBe(false);
    expect(canFreeze(cutoff, Date.parse(DUE) + FREEZE_DELAY_MS)).toBe(true);
    expect(canFreeze(sessionCutoff([]), Date.now())).toBe(false);
  });

  it("keeps stored results and counts only new or moved homework", () => {
    const stored = [report([], "same"), report([], "moved"), report([], "deleted")];
    const { toCount, kept } = splitStored(
      [
        { id: "same", dueAt: "2026-12-24T16:59:00+00:00" },
        { id: "moved", dueAt: AFTER },
        { id: "new", dueAt: DUE },
      ],
      stored,
    );
    expect(toCount.map((a) => a.id)).toEqual(["moved", "new"]);
    expect(kept.map((h) => h.id)).toEqual(["same", "deleted"]);
  });

  it("looks at who was enrolled at that moment", () => {
    const at = Date.parse(DUE);
    expect(isEnrolledAt({ joined_at: BEFORE, left_at: null }, at)).toBe(true);
    expect(isEnrolledAt({ joined_at: BEFORE, left_at: AFTER }, at)).toBe(true);
    expect(isEnrolledAt({ joined_at: AFTER, left_at: null }, at)).toBe(false);
    expect(isEnrolledAt({ joined_at: BEFORE, left_at: BEFORE }, at)).toBe(false);
  });
});

describe("answerTexts", () => {
  it("pairs every box with its key", () => {
    expect(answerTexts(boxes, ["せんせい", "はい"])).toEqual({ given: ["せんせい", "はい"], key: ["がくせい", "はい"] });
    expect(answerTexts(choice, 0)).toEqual({ given: ["a"], key: ["b"] });
    expect(answerTexts(choice, null)).toEqual({ given: [], key: ["b"] });
  });
});
