import { describe, expect, it } from "vitest";
import { parseFurigana } from "@/domain/furigana";
import { partQuestions, validateWorkbook } from "@/domain/workbook";
import { WORKBOOKS } from "./index";

const RUBY_OR_UNDERLINE_LEFTOVER = /[{}|]|\[\[|\]\]|<\/?[a-z]/u;

describe.each(WORKBOOKS.map((w) => [w.id, w] as const))("workbook %s", (_id, wb) => {
  it("passes validation", () => {
    expect(validateWorkbook(wb)).toEqual([]);
  });

  it("has well-formed furigana in every prompt and choice", () => {
    const bad: string[] = [];
    for (const part of wb.parts) {
      for (const group of part.groups) {
        const texts = [group.instruction ?? ""];
        for (const q of group.questions) {
          texts.push(q.prompt);
          if (q.kind === "choice") texts.push(...q.choices);
          if (q.kind === "text" && q.reply) texts.push(q.reply);
        }
        for (const t of texts) {
          const leftover = parseFurigana(t).some((s) => RUBY_OR_UNDERLINE_LEFTOVER.test(s.text));
          if (leftover) bad.push(t);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("gives every group a Japanese instruction", () => {
    const missing = wb.parts.flatMap((p) => p.groups.filter((g) => !g.instruction).map((g) => g.id));
    expect(missing).toEqual([]);
  });

  it("has questions in every part", () => {
    for (const part of wb.parts) expect(partQuestions(part).length).toBeGreaterThan(0);
  });
});
