import { describe, expect, it } from "vitest";
import { needsAiExtraction, parseTemplateText } from "./pdf-template";

const defaults = { lesson: 26, session: 1 as const, skill: "grammar" as const };

// Text exactly as unpdf extracts it from a LibreOffice-made PDF.
const SAMPLE =
  "Bài 27\n1. 日本語が＿＿＿。\nA. はなせます\nB. はなします\nC. はなしません\nĐáp án: A\n" +
  "2. わたしは ピアノが ＿＿＿。\nĐáp án: ひけます / 弾けます\n" +
  "3. まどから 山が ＿＿＿。\nA. 見えます\nB. 見られます\nĐáp án: A";

describe("parseTemplateText", () => {
  it("parses choice and fill questions and the lesson header", () => {
    const { drafts, skipped } = parseTemplateText(SAMPLE, defaults);
    expect(skipped).toEqual([]);
    expect(drafts).toHaveLength(3);
    expect(drafts[0]).toMatchObject({
      kind: "choice",
      lesson: 27,
      prompt: "日本語が＿＿＿。",
      choices: ["はなせます", "はなします", "はなしません"],
      correctIndex: 0,
    });
    expect(drafts[1]).toMatchObject({ kind: "fill", acceptedAnswers: ["ひけます", "弾けます"] });
  });

  it("accepts full-width markers and an answer given as choice text", () => {
    const text = "１．テスト\nＡ．いち\nＢ．に\nĐáp án：に";
    const { drafts } = parseTemplateText(text, defaults);
    expect(drafts[0]).toMatchObject({ kind: "choice", correctIndex: 1, lesson: 26 });
  });

  it("skips questions without an answer or with an unknown answer letter", () => {
    const text = "1. a\nA. x\nB. y\n2. b\nA. x\nB. y\nĐáp án: D\n3. c\nĐáp án: ok";
    const { drafts, skipped } = parseTemplateText(text, defaults);
    expect(skipped).toEqual([1, 2]);
    expect(drafts).toHaveLength(1);
  });

  it("keeps multi-line prompts and applies session headers", () => {
    const text = "Buổi 2\n1. 読んでください。\nきのう 雨が ふりました。\nĐáp án: ふりました";
    const { drafts } = parseTemplateText(text, defaults);
    expect(drafts[0]).toMatchObject({
      session: 2,
      prompt: "読んでください。\nきのう 雨が ふりました。",
    });
  });
});

describe("needsAiExtraction", () => {
  it("uses AI for scans with almost no text", () => {
    expect(needsAiExtraction("  \n ", 3, 0)).toBe(true);
  });
  it("uses AI when text exists but no template question matched", () => {
    expect(needsAiExtraction("x".repeat(500), 1, 0)).toBe(true);
  });
  it("stays free when the template parsed questions", () => {
    expect(needsAiExtraction(SAMPLE, 1, 3)).toBe(false);
  });
});
