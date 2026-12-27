import { describe, expect, it } from "vitest";
import { SAMPLE_WORKBOOKS } from "@/test/sample-workbooks";
import type { Workbook, WorkbookItem } from "./workbook";
import { workbookProblems } from "./workbook-checks";

const [early, later] = SAMPLE_WORKBOOKS;

/** The later sample lesson with one question of its first exercise replaced. */
function withItem(item: WorkbookItem, partId = "rb"): Workbook {
  return {
    ...later,
    parts: later.parts.map((p) =>
      p.id === partId ? { ...p, groups: [{ id: "g", title: "Bài 1", items: [item] }] } : p,
    ),
  };
}
const choice = (prompt: string): WorkbookItem => ({ id: "x", kind: "choice", prompt, choices: ["あ", "い"], correctIndex: 0 });

describe("workbookProblems", () => {
  it("accepts complete lessons", () => {
    expect(workbookProblems(early)).toEqual([]);
    expect(workbookProblems(later)).toEqual([]);
  });

  it("wants furigana on every kanji, except in the kanji part and never in titles", () => {
    expect(workbookProblems(withItem(choice("雨です")))).toEqual(["no furigana: 雨です"]);
    expect(workbookProblems(withItem(choice("雨です"), "kj"))).toEqual([]);
    expect(workbookProblems({ ...later, parts: [{ ...later.parts[0], title: "練習B" }] })).toEqual([
      "kanji in title: 練習B",
    ]);
  });

  it("wants romaji in the first lessons only", () => {
    expect(workbookProblems({ ...later, lesson: 3 })[0]).toMatch(/^no romaji/u);
    expect(workbookProblems({ ...early, lesson: 9 })[0]).toMatch(/^romaji after/u);
  });

  it("reports broken markup and keys that do not grade as shown", () => {
    expect(workbookProblems(withItem(choice("{あめ")))).toContain("markup: {あめ");
    const blank = { mode: "exact" as const, keys: ["あめ"], keyText: "ゆき" };
    expect(workbookProblems(withItem({ id: "x", kind: "blanks", prompt: "？", inline: false, blanks: [blank] }))).toEqual([
      "x shows another key than it grades",
    ]);
  });
});
