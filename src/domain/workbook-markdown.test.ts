import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseWorkbookMarkdown } from "./workbook-markdown";

const guide = readFileSync("public/mau-bai-tap.md", "utf8");
const sample = guide.slice(guide.indexOf("```") + 3, guide.lastIndexOf("```"));

describe("parseWorkbookMarkdown", () => {
  it("reads the sample the teacher downloads, leaving nothing out", () => {
    const { source, ignored } = parseWorkbookMarkdown(sample, 28);
    expect(ignored).toEqual([]);
    expect(source.parts).toEqual({ rb: "Renshuu B" });
    const [sentences, choice, table] = source.exercises;
    expect(sentences).toMatchObject({ id: "28-rb-1", t: "Bài 1: ～ながら", i: "Nối hai câu bằng ～ながら." });
    expect(sentences.items[0]).toMatchObject({ inline: false });
    expect(sentences.items[1]).toMatchObject({
      inline: true,
      b: [
        { k: "sent", keys: ["飲みながら", "のみながら"] },
        { k: "sent", keys: ["読みます", "よみます", "読む", "よむ"] },
      ],
      n: "ます bỏ đi rồi thêm ながら.",
    });
    expect(choice).toMatchObject({ img: ["tranh-1.png"], items: [{ c: true, o: ["が", "に"], a: 0 }] });
    expect(table.cols).toEqual(["Vます", "Thể khả năng"]);
    expect(table.items).toHaveLength(2);
    expect(table.items[0].cells?.[1].b?.keys).toEqual(["書けます", "かけます"]);
  });

  it("accepts bold labels, keyboard boxes, exact and free answers, and a word box", () => {
    const { source } = parseWorkbookMarkdown(
      ["## Kanji", "### Viết", "Từ: ~~山[やま]~~ / 川[かわ]", "1. がっこう → ___", "**Đáp án (đúng y):** 学校", "2) Bạn thích gì?", "Đáp án: tự do (mẫu: 本[ほん]です)"].join("\n"),
      5,
    );
    const [e] = source.exercises;
    expect(e.part).toBe("kj");
    expect(e.w?.map((w) => w.s)).toEqual([true, false]);
    expect(e.items[0]).toMatchObject({ h: "がっこう → ＿＿", inline: true, b: [{ k: "x", keys: ["学校"] }] });
    expect(e.items[1].b).toEqual([{ k: "req", req: [], model: "本です" }]);
  });

  it("keeps two parts with the same usual name apart", () => {
    const { source } = parseWorkbookMarkdown("## Fukushuu A\n### x\n1. a\nĐáp án: b\n## Fukushuu B\n### y\n1. a\nĐáp án: b", 2);
    expect(Object.keys(source.parts)).toEqual(["fk", "fukushuu-b"]);
  });
});
