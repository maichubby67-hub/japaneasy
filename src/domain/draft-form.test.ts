import { describe, expect, it } from "vitest";
import { draftToRow, rowsToDrafts } from "./draft-form";
import type { DraftQuestion } from "./schemas";

const choice: DraftQuestion = {
  kind: "choice",
  lesson: 27,
  session: 1,
  skill: "grammar",
  prompt: "日本語が＿＿＿。",
  choices: ["はなせます", "はなします"],
  correctIndex: 0,
};

describe("draft form round trip", () => {
  it("converts a draft to a row and back unchanged", () => {
    const result = rowsToDrafts([draftToRow(choice)]);
    expect(result).toEqual({ ok: true, drafts: [choice] });
  });

  it("drops blank lines in accepted answers", () => {
    const row = { ...draftToRow(choice), kind: "fill" as const, acceptedText: "ひけます\n\n弾けます " };
    const result = rowsToDrafts([row]);
    expect(result.ok && result.drafts[0]).toMatchObject({ acceptedAnswers: ["ひけます", "弾けます"] });
  });

  it("reports invalid rows by number", () => {
    const bad = { ...draftToRow(choice), choicesText: "only one" };
    expect(rowsToDrafts([draftToRow(choice), bad])).toEqual({ ok: false, invalid: [2] });
  });
});
