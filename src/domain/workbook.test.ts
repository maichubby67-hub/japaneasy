import { describe, expect, it } from "vitest";
import { parseFurigana, plainText } from "./furigana";
import {
  gradePart,
  isWorkbookAnswered,
  isWorkbookCorrect,
  normalizeTyped,
  reviewPart,
  type WorkbookPart,
  type WorkbookQuestion,
} from "./workbook";

const transform: WorkbookQuestion = {
  id: "t",
  kind: "text",
  prompt: "x",
  blanks: [["パソコンを買えません。お金が足りないんです。", "ぱそこんをかえません。おかねがたりないんです。"]],
};

describe("normalizeTyped", () => {
  it("ignores spaces and punctuation, unifies kana and romaji", () => {
    expect(normalizeTyped(" パソコン を、かえません。")).toBe("ぱそこんをかえません");
    expect(normalizeTyped("pasokon")).toBe("ぱそこん");
    expect(normalizeTyped("１０時")).toBe("10時");
  });
});

describe("isWorkbookCorrect", () => {
  it("accepts the kanji key, the kana key, and mixed katakana/hiragana", () => {
    expect(isWorkbookCorrect(transform, ["パソコンを買えません お金が足りないんです"])).toBe(true);
    expect(isWorkbookCorrect(transform, ["ぱそこんをかえません。おかねがたりないんです"])).toBe(true);
    expect(isWorkbookCorrect(transform, ["パソコンをかえません。おかねがたりないんです。"])).toBe(true);
    expect(isWorkbookCorrect(transform, ["パソコンを買いません"])).toBe(false);
  });

  it("needs every blank right", () => {
    const q: WorkbookQuestion = { id: "f", kind: "text", prompt: "x", blanks: [["の"], ["に"]] };
    expect(isWorkbookCorrect(q, ["の", "に"])).toBe(true);
    expect(isWorkbookCorrect(q, ["の", "を"])).toBe(false);
    expect(isWorkbookCorrect(q, ["の"])).toBe(false);
  });

  it("grades choices by index and never scores open questions", () => {
    const c: WorkbookQuestion = { id: "c", kind: "choice", prompt: "x", choices: ["○", "×"], correctIndex: 1 };
    expect(isWorkbookCorrect(c, 1)).toBe(true);
    expect(isWorkbookCorrect(c, 0)).toBe(false);
  });
});

describe("gradePart and reviewPart", () => {
  const part: WorkbookPart = {
    id: "p",
    title: "P",
    groups: [
      {
        id: "g",
        questions: [
          { id: "q1", kind: "choice", prompt: "1", choices: ["a", "b"], correctIndex: 0 },
          { id: "q2", kind: "text", prompt: "2", blanks: [["ねこ"]] },
          { id: "q3", kind: "open", prompt: "3", model: "自由" },
        ],
      },
    ],
  };

  it("scores only choice and text questions", () => {
    expect(gradePart(part, { q1: 0, q2: ["いぬ"], q3: "なにか" })).toEqual({ score: 1, maxScore: 2 });
  });

  it("lists wrong answers and open questions separately", () => {
    const { wrong, open } = reviewPart(part, { q1: 0, q2: ["いぬ"], q3: "なにか" });
    expect(wrong.map((w) => [w.number, w.given, w.key])).toEqual([[2, "いぬ", "ねこ"]]);
    expect(open.map((o) => [o.number, o.given, o.key])).toEqual([[3, "なにか", "自由"]]);
  });

  it("requires every blank before counting a question as answered", () => {
    const q = part.groups[0].questions[1];
    expect(isWorkbookAnswered(q, ["ねこ"])).toBe(true);
    expect(isWorkbookAnswered(q, [" "])).toBe(false);
  });
});

describe("furigana notation", () => {
  it("parses ruby pairs and underlines", () => {
    expect(parseFurigana("{毎月|まいつき}、[[見ます]]。")).toEqual([
      { text: "毎月", reading: "まいつき" },
      { text: "、" },
      { text: "見ます", underline: true },
      { text: "。" },
    ]);
    expect(plainText("{山|やま}へ{行|い}きます")).toBe("山へ行きます");
  });
});
