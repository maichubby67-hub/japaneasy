import { describe, expect, it } from "vitest";
import { parseFurigana } from "@/domain/furigana";
import { isBlankCorrect, itemBlanks, partItems, validateWorkbook } from "@/domain/workbook";
import { WORKBOOKS } from "./index";

const LEFTOVER_MARKUP = /[{}|]|\[\[|\]\]|<\/?[a-z]/u;

describe.each(WORKBOOKS.map((w) => [w.id, w] as const))("workbook %s", (_id, wb) => {
  it("passes validation", () => {
    expect(validateWorkbook(wb)).toEqual([]);
  });

  it("has well-formed furigana everywhere", () => {
    const texts: string[] = [];
    for (const part of wb.parts) {
      for (const group of part.groups) {
        texts.push(...(group.examples ?? []), ...(group.wordBox ?? []).map((w) => w.text));
        for (const item of group.items) {
          if (item.kind === "table") texts.push(...item.cells.flatMap((c) => ("given" in c ? [c.given] : [])));
          else texts.push(item.prompt);
          if (item.kind === "choice") texts.push(...item.choices);
        }
      }
    }
    const bad = texts.filter((t) => parseFurigana(t).some((s) => LEFTOVER_MARKUP.test(s.text)));
    expect(bad).toEqual([]);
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
