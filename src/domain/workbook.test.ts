import { describe, expect, it } from "vitest";
import { parseFurigana, plainText } from "./furigana";
import {
  gradePart,
  isBlankCorrect,
  isItemAnswered,
  lessonScore,
  matchesPattern,
  normalizeTyped,
  percentScore,
  splitInline,
  wrongBoxes,
  type Blank,
  type WorkbookPart,
} from "./workbook";

const sentence: Blank = {
  mode: "sentence",
  keys: ["お金が足りないんです。"],
  patterns: ["{お金|おかね}が{足|た}りないんです。"],
};

describe("normalizeTyped", () => {
  it("ignores spaces and punctuation, unifies kana and romaji", () => {
    expect(normalizeTyped(" パソコン を、かえません。")).toBe("ぱそこんをかえません");
    expect(normalizeTyped("pasokon")).toBe("ぱそこん");
    expect(normalizeTyped("１０時")).toBe("10時");
  });
});

describe("sentence boxes", () => {
  it("accept the key, all kana, or any kanji/kana mix, ignoring punctuation", () => {
    expect(isBlankCorrect(sentence, "お金が足りないんです")).toBe(true);
    expect(isBlankCorrect(sentence, "おかねがたりないんです。")).toBe(true);
    expect(isBlankCorrect(sentence, "お金がたりないんです")).toBe(true);
    expect(isBlankCorrect(sentence, "okane ga tarinai n desu")).toBe(true);
    expect(isBlankCorrect(sentence, "お金がないんです")).toBe(false);
  });

  it("match readings with alternatives", () => {
    expect(matchesPattern("{一人|ひとり}で{行|い}けます", "ひとりで行けます")).toBe(true);
    expect(matchesPattern("{来|き|く|こ}られます", "こられます")).toBe(true);
    expect(matchesPattern("{来|き|く|こ}られます", "らいられます")).toBe(false);
  });
});

describe("exact and contains boxes", () => {
  it("exact needs one of the keys (width, romaji, katakana unified)", () => {
    const b: Blank = { mode: "exact", keys: ["に"] };
    expect(isBlankCorrect(b, " ni ")).toBe(true);
    expect(isBlankCorrect(b, "を")).toBe(false);
  });

  it("contains needs every required fragment", () => {
    const b: Blank = { mode: "contains", keys: [], required: ["んですか"], model: "どこで買ったんですか" };
    expect(isBlankCorrect(b, "いくらだったんですか。")).toBe(true);
    expect(isBlankCorrect(b, "どこで買いましたか")).toBe(false);
  });
});

describe("scoring", () => {
  const part: WorkbookPart = {
    id: "p",
    title: "P",
    groups: [
      {
        id: "g",
        title: "G",
        items: [
          { id: "c", kind: "choice", prompt: "1", choices: ["a", "b"], correctIndex: 0 },
          {
            id: "f",
            kind: "blanks",
            prompt: "9時（　）新幹線（　）",
            inline: true,
            blanks: [
              { mode: "exact", keys: ["の"] },
              { mode: "exact", keys: ["に"] },
            ],
          },
          {
            id: "t",
            kind: "table",
            cells: [{ given: "書きます" }, { blank: { mode: "exact", keys: ["書けます", "かけます"] } }],
          },
        ],
      },
    ],
  };

  it("gives one point per box and per choice", () => {
    expect(gradePart(part, { c: 0, f: ["の", "を"], t: ["かけます"] })).toEqual({ score: 3, maxScore: 4 });
  });

  it("lists each wrong box", () => {
    const wrong = wrongBoxes(part, { c: 1, f: ["の", "を"], t: ["かけます"] });
    expect(wrong.map((w) => [w.item.id, w.box, w.given, w.key])).toEqual([
      ["c", null, "b", "a"],
      ["f", 1, "を", "に"],
    ]);
  });

  it("requires every box before an item counts as answered", () => {
    expect(isItemAnswered(part.groups[0].items[1], ["の"])).toBe(false);
    expect(isItemAnswered(part.groups[0].items[1], ["の", "に"])).toBe(true);
  });

  it("uses the 100-point scale and averages parts equally for the lesson", () => {
    expect(percentScore(3, 4)).toBe(75);
    expect(lessonScore([100, 50])).toBe(75);
  });
});

describe("inline prompts and furigana", () => {
  it("splits at ＿＿ and （　） markers", () => {
    expect(splitInline("{山|やま}（　）＿＿＿が").map((p) => p.marker)).toEqual(["（　）", "＿＿＿", ""]);
  });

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
