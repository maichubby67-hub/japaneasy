import { describe, expect, it } from "vitest";
import { SAMPLE_WORKBOOKS } from "@/test/sample-workbooks";
import { partItems, WorkbookItemSchema } from "@/domain/workbook";
import { exerciseRows, workbookQuestionRows } from "./exercises";

const exercises = exerciseRows(SAMPLE_WORKBOOKS);
const ids = new Map(exercises.map((e, i) => [e.source_ref ?? null, `id-${i}`]));
const questions = workbookQuestionRows(SAMPLE_WORKBOOKS, ids);

describe("workbooks to exercise bank", () => {
  it("keeps every exercise and question, each with a unique source_ref", () => {
    const parts = SAMPLE_WORKBOOKS.flatMap((w) => w.parts);
    expect(exercises).toHaveLength(parts.flatMap((p) => p.groups).length);
    expect(questions).toHaveLength(parts.flatMap(partItems).length);
    expect(new Set(exercises.map((e) => e.source_ref)).size).toBe(exercises.length);
    expect(new Set(questions.map((q) => q.source_ref)).size).toBe(questions.length);
  });

  it("stores content that parses back to the same item", () => {
    for (const q of questions) {
      expect(WorkbookItemSchema.parse(JSON.parse(JSON.stringify(q.content))), q.source_ref ?? "").toEqual(q.content);
      expect(q.max_score).toBeGreaterThan(0);
    }
  });

  it("puts practice B and kanji in session 1, the rest in session 2", () => {
    const sessionOf = (ref: string) => exercises.find((e) => e.source_ref?.startsWith(ref))?.session_no;
    expect(sessionOf("bai-26/rb/")).toBe(1);
    expect(sessionOf("bai-26/kj/")).toBe(1);
    expect(sessionOf("bai-26/fk/")).toBe(2);
    expect(sessionOf("bai-2/renshuu/")).toBe(1);
  });

  it("refuses to store questions of an exercise that was not saved", () => {
    expect(() => workbookQuestionRows(SAMPLE_WORKBOOKS, new Map())).toThrow(/was not stored/);
  });
});
