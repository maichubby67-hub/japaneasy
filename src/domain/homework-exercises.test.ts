import { describe, expect, it } from "vitest";
import { SAMPLE_WORKBOOKS } from "@/test/sample-workbooks";
import {
  buildExercises,
  gradeExercise,
  sumScores,
  toPublicItem,
  workbookQuestion,
  WorkbookQuestionSchema,
  type WorkbookAnswers,
  type WorkbookQuestion,
} from "./homework-exercises";
import { itemBlanks, partItems, type WorkbookItem } from "./workbook";

const blank = (key: string) => ({ mode: "exact" as const, keys: [key] });
const table: WorkbookItem = { id: "t", kind: "table", cells: [{ given: "行きます" }, { blank: blank("いって") }] };
const two: WorkbookItem = {
  id: "b",
  kind: "blanks",
  prompt: "＿＿と＿＿",
  inline: true,
  blanks: [blank("あ"), blank("い")],
  note: "secret note",
};
const choice: WorkbookItem = { id: "c", kind: "choice", prompt: "？", choices: ["は", "が"], correctIndex: 1 };

const questions: WorkbookQuestion[] = [
  workbookQuestion("q1", "ex1", two),
  workbookQuestion("q2", "ex1", choice),
  workbookQuestion("q3", "ex2", table),
];
const headers = [
  { id: "ex2", part: "Renshuu B", title: "Bài 2", instruction: null, layout: { columns: ["ます", "て"] } },
  { id: "ex1", part: "Renshuu B", title: "Bài 1", instruction: "Điền", layout: {} },
];
const right: WorkbookAnswers = { q1: ["あ", "え"], q2: 1 };

describe("answers stay on the server until submitted", () => {
  it("removes every key, reading, model answer and note from every real question", () => {
    for (const item of SAMPLE_WORKBOOKS.flatMap((w) => w.parts).flatMap(partItems)) {
      const open = toPublicItem(item);
      expect(itemBlanks(open).flatMap((b) => [...b.keys, b.patterns, b.required, b.model].filter(Boolean))).toEqual([]);
      expect(itemBlanks(open)).toHaveLength(itemBlanks(item).length);
      expect("note" in open).toBe(false);
      if (open.kind === "choice") expect(open.correctIndex).toBe(-1);
    }
  });

  it("shows the key of a submitted exercise only", () => {
    const [first, second] = buildExercises(questions, headers, right);
    expect(first.submitted).toEqual(right);
    expect(first.group.items[1]).toMatchObject({ id: "q2", correctIndex: 1 });
    expect(second.submitted).toBeNull();
    expect(JSON.stringify(second)).not.toContain("いって");
  });

  it("keeps an exercise open while one of its questions is missing", () => {
    expect(buildExercises(questions, headers, { q1: ["あ", "い"] })[0].submitted).toBeNull();
  });

  it("follows the assigned order and carries the exercise header", () => {
    const groups = buildExercises(questions, headers, {}).map((e) => e.group);
    expect(groups.map((g) => g.title)).toEqual(["Bài 1", "Bài 2"]);
    expect(groups[0].instruction).toBe("Điền");
    expect(groups[1].columns).toEqual(["ます", "て"]);
  });
});

describe("grading one exercise", () => {
  const own = questions.slice(0, 2);
  it("gives one point per box", () => {
    const graded = gradeExercise(own, right);
    expect(graded?.map((g) => [g.score, g.maxScore])).toEqual([
      [1, 2],
      [1, 1],
    ]);
    expect(sumScores((graded ?? []).map((g) => ({ score: g.score, max_score: g.maxScore })))).toEqual({
      score: 2,
      max_score: 3,
    });
  });
  it("refuses an exercise with an empty box or a missing question", () => {
    expect(gradeExercise(own, { q1: ["あ", " "], q2: 1 })).toBeNull();
    expect(gradeExercise(own, { q1: ["あ", "い"] })).toBeNull();
  });
});

it("survives being stored as a snapshot", () => {
  for (const q of questions) expect(WorkbookQuestionSchema.parse(JSON.parse(JSON.stringify(q)))).toEqual(q);
});
