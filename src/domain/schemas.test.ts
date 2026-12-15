import { describe, expect, it } from "vitest";
import { MAX_CHOICES } from "@/constants/app";
import { toPublicQuestion } from "./questions";
import {
  DraftQuestionSchema,
  SubmitAttemptSchema,
  VerifyCodeSchema,
  createAssignmentSchema,
} from "./schemas";

const base = { lesson: 27, session: 1, skill: "grammar", prompt: "日本語が＿＿＿。" };
const UUID = "3f1c2a7e-8b4d-4c1a-9f0e-2b6d7c8a9e10";

describe("DraftQuestionSchema", () => {
  it("accepts a valid choice question", () => {
    const q = { ...base, kind: "choice", choices: ["はなせます", "はなします"], correctIndex: 0 };
    expect(DraftQuestionSchema.safeParse(q).success).toBe(true);
  });

  it("rejects correctIndex out of range", () => {
    const q = { ...base, kind: "choice", choices: ["a", "b"], correctIndex: 2 };
    expect(DraftQuestionSchema.safeParse(q).success).toBe(false);
  });

  it("rejects duplicate or too many choices", () => {
    const dup = { ...base, kind: "choice", choices: ["a", "a"], correctIndex: 0 };
    const many = {
      ...base,
      kind: "choice",
      choices: Array.from({ length: MAX_CHOICES + 1 }, (_, i) => `c${i}`),
      correctIndex: 0,
    };
    expect(DraftQuestionSchema.safeParse(dup).success).toBe(false);
    expect(DraftQuestionSchema.safeParse(many).success).toBe(false);
  });

  it("requires at least one accepted answer for fill questions", () => {
    expect(DraftQuestionSchema.safeParse({ ...base, kind: "fill", acceptedAnswers: [] }).success)
      .toBe(false);
    expect(
      DraftQuestionSchema.safeParse({ ...base, kind: "fill", acceptedAnswers: ["ひけます"] }).success,
    ).toBe(true);
  });

  it("rejects a lesson outside 1-50 and a blank prompt", () => {
    const q = { ...base, kind: "fill", acceptedAnswers: ["x"] };
    expect(DraftQuestionSchema.safeParse({ ...q, lesson: 51 }).success).toBe(false);
    expect(DraftQuestionSchema.safeParse({ ...q, prompt: "  " }).success).toBe(false);
  });
});

describe("createAssignmentSchema", () => {
  const now = () => new Date("2026-12-14T10:00:00Z");
  const schema = createAssignmentSchema(now);
  const input = {
    title: "Bài 27 - Ngữ pháp",
    lesson: 27,
    dueAt: "2026-12-20T23:59:00+07:00",
    questionIds: [UUID],
    targets: [{ kind: "class", classId: UUID }],
  };

  it("accepts a future due date and at least one target", () => {
    expect(schema.safeParse(input).success).toBe(true);
  });

  it("rejects a past due date", () => {
    expect(schema.safeParse({ ...input, dueAt: "2026-12-13T00:00:00Z" }).success).toBe(false);
  });

  it("rejects an assignment with no targets or no questions", () => {
    expect(schema.safeParse({ ...input, targets: [] }).success).toBe(false);
    expect(schema.safeParse({ ...input, questionIds: [] }).success).toBe(false);
  });
});

describe("SubmitAttemptSchema", () => {
  it("accepts index, text and blank answers", () => {
    const ok = SubmitAttemptSchema.safeParse({
      assignmentId: UUID,
      answers: { q1: 0, q2: "はなせます", q3: null },
    });
    expect(ok.success).toBe(true);
  });

  it("rejects a non-uuid assignment id", () => {
    expect(SubmitAttemptSchema.safeParse({ assignmentId: "x", answers: {} }).success).toBe(false);
  });
});

describe("toPublicQuestion", () => {
  it("never includes answers", () => {
    const choice = toPublicQuestion({
      id: "q1",
      kind: "choice",
      prompt: "p",
      choices: ["a", "b"],
      correctIndex: 1,
    });
    const fill = toPublicQuestion({ id: "q2", kind: "fill", prompt: "p", acceptedAnswers: ["x"] });
    expect(choice).toEqual({ id: "q1", kind: "choice", prompt: "p", choices: ["a", "b"] });
    expect(JSON.stringify(fill)).not.toContain("x");
  });
});

describe("VerifyCodeSchema", () => {
  it("accepts a 6-digit code with spaces trimmed and rejects letters", () => {
    expect(VerifyCodeSchema.safeParse({ email: "a@b.co", code: " 123456 " }).success).toBe(true);
    expect(VerifyCodeSchema.safeParse({ email: "a@b.co", code: "123 456" }).data?.code).toBe("123456");
    expect(VerifyCodeSchema.safeParse({ email: "a@b.co", code: "１２３４５６" }).data?.code).toBe("123456");
    expect(VerifyCodeSchema.safeParse({ email: "a@b.co", code: "12ab" }).success).toBe(false);
    expect(VerifyCodeSchema.safeParse({ email: "a@b.co", code: "12345" }).success).toBe(false);
  });
});
