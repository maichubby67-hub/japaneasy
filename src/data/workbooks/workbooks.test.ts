import { describe, expect, it } from "vitest";
import { WORKBOOK_KANJI_PART } from "@/constants/app";
import { parseFurigana, parseWords, plainText, type FuriganaWord } from "@/domain/furigana";
import {
  blankKeyLabel,
  blankKeyText,
  isBlankCorrect,
  itemBlanks,
  partItems,
  validateWorkbook,
  type WorkbookPart,
} from "@/domain/workbook";
import { WORKBOOKS } from "./index";

const LEFTOVER_MARKUP = /[{}|《》]|\[\[|\]\]|<\/?[a-z]/u;

const KANJI = /[\u4e00-\u9fff々]/u;
const JAPANESE = /[ぁ-ゖァ-ヺ\u4e00-\u9fff]/u;
/** Romaji below the text helps beginners up to this lesson (the teacher's rule). */
const LAST_ROMAJI_LESSON = 8;

const hasJapanese = (w: FuriganaWord) => w.segments.some((s) => JAPANESE.test(s.text));

/** Every text of a part that a student can see, keys and notes included. */
function partTexts(part: WorkbookPart): string[] {
  return part.groups.flatMap((group) => [
    group.instruction ?? "",
    ...(group.examples ?? []),
    ...(group.wordBox ?? []).map((w) => w.text),
    ...(group.columns ?? []),
    ...group.items.flatMap((item) => [
      ...(item.kind === "table"
        ? item.cells.flatMap((c) => ("given" in c ? [c.given] : []))
        : [item.prompt, item.note ?? ""]),
      ...(item.kind === "choice" ? item.choices : []),
      ...itemBlanks(item).flatMap((b) => [b.prefix ?? "", blankKeyLabel(b)]),
    ]),
  ]);
}

describe.each(WORKBOOKS.map((w) => [w.id, w] as const))("workbook %s", (_id, wb) => {
  it("passes validation", () => {
    expect(validateWorkbook(wb)).toEqual([]);
  });

  it("has well-formed furigana everywhere", () => {
    const bad = wb.parts.flatMap(partTexts).filter((t) => parseFurigana(t).some((s) => LEFTOVER_MARKUP.test(s.text)));
    expect(bad).toEqual([]);
  });

  // If one of these fails: node scripts/annotate-workbook.mjs src/data/workbooks/bai-<n>.json
  it("has furigana on every kanji outside the kanji part", () => {
    const missing = wb.parts
      .filter((p) => p.id !== WORKBOOK_KANJI_PART)
      .flatMap(partTexts)
      .filter((t) => parseFurigana(t).some((s) => !s.reading && KANJI.test(s.text)));
    expect(missing).toEqual([]);
    // Titles are shown as plain text, so they hold no kanji.
    expect(wb.parts.flatMap((p) => [p.title, ...p.groups.map((g) => g.title)]).filter((t) => KANJI.test(t))).toEqual([]);
  });

  it("has romaji in the first lessons only", () => {
    const isEarly = wb.lesson <= LAST_ROMAJI_LESSON;
    const wrong = wb.parts
      .filter((p) => p.id !== WORKBOOK_KANJI_PART)
      .flatMap(partTexts)
      .filter((t) => parseWords(t).some((w) => (isEarly ? !w.romaji && hasJapanese(w) : Boolean(w.romaji))));
    expect(wrong).toEqual([]);
  });

  it("shows the same key as it grades", () => {
    const boxes = wb.parts.flatMap(partItems).flatMap(itemBlanks);
    expect(boxes.filter((b) => plainText(blankKeyLabel(b)) !== blankKeyText(b)).map((b) => b.keyText)).toEqual([]);
  });

  it("accepts every key of every box", () => {
    const failing: string[] = [];
    for (const part of wb.parts) {
      for (const item of partItems(part)) {
        for (const blank of itemBlanks(item)) {
          const answers = blank.mode === "contains" ? [blank.model ?? ""] : blank.keys;
          for (const a of answers) if (a && !isBlankCorrect(blank, a)) failing.push(`${item.id}: ${a}`);
        }
      }
    }
    expect(failing).toEqual([]);
  });
});
