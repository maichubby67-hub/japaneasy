import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { isBlankCorrect, itemBlanks } from "@/domain/workbook";
import { readWorkbookFiles, WorkbookFileError, type FileEntry } from "./workbook-file";

const tools = {
  // One token for the whole answer, with a reading for the one sentence that needs it.
  tokenize: (text: string) => [{ surface_form: text, reading: text === "食べます" ? "タベマス" : undefined }],
  measure: async () => ({ width: 40, height: 30 }),
};
const file = (name: string, text: string): FileEntry => ({ name, bytes: new Uint8Array(strToU8(text)) });
const read = (...files: FileEntry[]) => readWorkbookFiles(files, tools);
const problem = async (...files: FileEntry[]) => {
  const error = await read(...files).catch((e: unknown) => e);
  return error instanceof WorkbookFileError ? [error.problem, error.where] : error;
};

const SHORT_KEYS = {
  lesson: 28,
  parts: { rb: "Renshuu B" },
  exercises: [
    {
      id: "28-RB1",
      part: "rb",
      t: "Bài 1",
      items: [
        { h: "5<ruby>時<rt>とき</rt></ruby>に＿＿。", inline: 1, b: [{ k: "sent", keys: ["食べます"] }] },
        { c: 1, h: "（　）", o: ["は", "が"], a: 1 },
      ],
    },
  ],
};
const BRACKETS = {
  lesson: "Minna no Nihongo – Bài 2 (第２課)",
  images: { b94a: "images/b94a.png" },
  parts: [
    {
      id: "renshuu",
      name: "Renshuu B",
      exercises: [
        { id: "1", title: "Bài 1", images: ["b94a"], questions: [{ prompt: "[tranh 1)] ＿＿は 本[ほん]です。", blanks: [{ answer: "それ" }] }] },
        { id: "2", title: "Nghe", questions: [{ prompt: "＿＿", blanks: [{ answer: null }] }] },
      ],
    },
  ],
};

describe("readWorkbookFiles", () => {
  it("reads the short-key JSON, fixing known wrong furigana", async () => {
    const [{ workbook }] = await read(file("a.json", JSON.stringify(SHORT_KEYS)));
    expect(workbook.id).toBe("bai-28");
    const [first, second] = workbook.parts[0].groups[0].items;
    expect(first).toMatchObject({ prompt: "5{時|じ}に＿＿。", inline: true });
    expect(isBlankCorrect(itemBlanks(first)[0], "たべます")).toBe(true);
    expect(second).toMatchObject({ kind: "choice", correctIndex: 1 });
  });

  it("reads a zip with pictures and names what it left out", async () => {
    const zip = zipSync({
      "Bai2/Bai2_BaiTap.json": strToU8(JSON.stringify(BRACKETS)),
      "Bai2/images/b94a.png": strToU8("png"),
      "__MACOSX/Bai2/._Bai2_BaiTap.json": strToU8("junk"),
    });
    const [{ workbook, pictures, leftOut }] = await read({ name: "bai2.zip", bytes: new Uint8Array(zip) });
    expect(workbook.lesson).toBe(2);
    expect(leftOut).toEqual(["Nghe"]);
    expect(pictures).toHaveLength(1);
    expect(workbook.parts[0].groups[0].images).toEqual([{ src: `/workbook-images/${pictures[0].path}`, width: 40, height: 30 }]);
  });

  it("reads Markdown, also when it only wraps JSON", async () => {
    const [typed] = await read(file("Bai30.md", "## Mondai\n### Bài 1\n1. a\nĐáp án: b"));
    expect(typed.workbook.id).toBe("bai-30");
    const [wrapped] = await read(file("x.md", `Đây là file:\n\`\`\`json\n${JSON.stringify(SHORT_KEYS)}\n\`\`\``));
    expect(wrapped.workbook.id).toBe("bai-28");
  });

  it("says what is wrong and where", async () => {
    expect(await problem(file("a.json", "{"))).toEqual(["unreadable", "a.json"]);
    expect(await problem(file("a.json", `{"lesson":28,"sections":[]}`))).toEqual(["unknownFormat", "a.json"]);
    expect(await problem(file("a.json", JSON.stringify({ ...SHORT_KEYS, lesson: null })))).toEqual(["noLesson", "a.json"]);
    expect(await problem(file("a.md", "# Bài 28\nxin chào"))).toEqual(["empty", "a.md"]);
    expect(await problem(file("a.md", "# Bài 28\n## Mondai\n### Bài 1\n1. a\nĐáp án: b\n2. c"))).toEqual(["badQuestion", "Mondai › Bài 1 › 2"]);
    expect(await problem(file("bai2.json", JSON.stringify(BRACKETS)))).toEqual(["missingImage", "images/b94a.png"]);
  });
});
