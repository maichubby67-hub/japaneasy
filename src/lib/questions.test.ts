import { describe, expect, it } from "vitest";
import { LESSONS } from "@/data/lessons";
import { DraftQuestionSchema } from "@/domain/schemas";
import { rowToQuestion, seedRows } from "./questions";

describe("seedRows", () => {
  const rows = seedRows(Object.values(LESSONS));

  it("has one row per authored question with a unique source_ref", () => {
    const refs = rows.map((r) => r.source_ref);
    expect(new Set(refs).size).toBe(rows.length);
    expect(rows.length).toBeGreaterThan(0);
  });

  it("produces rows that satisfy the draft question contract", () => {
    for (const r of rows) {
      const candidate =
        r.kind === "choice"
          ? { ...r, choices: r.choices, correctIndex: r.correct_index }
          : { ...r, acceptedAnswers: r.accepted_answers };
      const parsed = DraftQuestionSchema.safeParse({ ...candidate, passage: r.passage ?? undefined });
      expect(parsed.success, r.source_ref ?? "").toBe(true);
    }
  });
});

describe("rowToQuestion", () => {
  it("maps a fill row and keeps the passage", () => {
    const q = rowToQuestion({
      id: "q1",
      lesson: 27,
      session: 2,
      skill: "reading",
      kind: "fill",
      prompt: "p",
      passage: "text",
      choices: null,
      correct_index: null,
      accepted_answers: ["a"],
      source: "seed",
      source_ref: "l27-x",
      pdf_import_id: null,
      exercise_id: null,
      position: 0,
      content: null,
      max_score: 1,
      explanation_vi: null,
      created_at: "",
      updated_at: "",
    });
    expect(q).toEqual({ id: "q1", kind: "fill", prompt: "p", passage: "text", acceptedAnswers: ["a"] });
  });
});
