#!/usr/bin/env node
// Turn a typed .docx or text PDF into the "Bài tập thêm" part of a lesson
// workbook. Format of the document:
//
//   Bài tập 1: Trợ từ
//   Hướng dẫn: Điền trợ từ thích hợp.
//   Ví dụ: わたしは 学生(がくせい)です。
//   1. 駅(えき)（　）友達(ともだち)（　）会(あ)いました。
//   Đáp án: で | に                    one box per "|"; "/" separates spellings
//   2. 毎朝(まいあさ)、⟦こーひー⟧を のみます。
//   A. ...   B. ...  (one per line)
//   Đáp án: B
//   Giải thích: ...
//
// Furigana: 漢字(かんじ) or 漢字[かんじ], or Word's own phonetic guide.
// Underline: Word underline, or ⟦...⟧. A scanned PDF has no text to read and
// is refused, and a PDF loses Word underlines, so mark words there with ⟦...⟧.
// Questions that cannot be graded are listed, never dropped silently.
//
// Usage: node scripts/convert-extra-doc.mjs <lesson> <file.docx|file.pdf> <workbook.json>
//   Adds to (or updates) part "sp" of the workbook file, keeping other parts.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { extractText, getDocumentProxy } from "unpdf";

const PART_ID = "sp";
const PART_TITLE = "Bài tập thêm";
const MIN_TEXT_CHARS = 20;

const [lessonArg, input, workbookFile] = process.argv.slice(2);
const lesson = Number(lessonArg);
if (!Number.isInteger(lesson) || lesson < 1 || lesson > 50 || !input || !workbookFile) {
  console.error("Usage: node scripts/convert-extra-doc.mjs <lesson 1-50> <file.docx|file.pdf> <workbook.json>");
  process.exit(1);
}

const decode = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const runText = (xml) =>
  decode(
    [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br)\b[^>]*\/>/g)]
      .map((m) => m[1] ?? (m[2] === "br" ? "\n" : " "))
      .join(""),
  );

/** Paragraphs of a .docx, with phonetic guides as 漢字[よみ] and underlined words as ⟦…⟧. */
function docxText(bytes) {
  const entry = unzipSync(bytes, { filter: (f) => f.name === "word/document.xml" })["word/document.xml"];
  if (!entry) throw new Error("not a Word document");
  const paragraphs = strFromU8(entry).match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? [];
  return paragraphs
    .map((p) => {
      const flat = p.replace(/<w:ruby>([\s\S]*?)<\/w:ruby>/g, (_, r) => {
        const reading = runText(/<w:rt>([\s\S]*?)<\/w:rt>/.exec(r)?.[1] ?? "");
        const base = runText(/<w:rubyBase>([\s\S]*?)<\/w:rubyBase>/.exec(r)?.[1] ?? "");
        return `<w:t>${base}[${reading}]</w:t>`;
      });
      return (flat.match(/<w:r[ >][\s\S]*?<\/w:r>/g) ?? [])
        .map((run) => {
          const text = runText(run);
          const underlined = /<w:u\b(?![^>]*w:val="none")/.test(run) && /[\p{L}\p{N}]/u.test(text);
          return underlined ? `⟦${text}⟧` : text;
        })
        .join("")
        .replaceAll("⟧⟦", "");
    })
    .join("\n");
}

async function pdfText(bytes) {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  return (await extractText(pdf, { mergePages: false })).text.join("\n");
}

const FURIGANA = /([\u4e00-\u9fff々]+)[[(（]([ぁ-ゖァ-ヺー]+)[\])）]/gu;
const ruby = (s) =>
  s.replace(FURIGANA, "<ruby>$1<rt>$2</rt></ruby>").replaceAll("⟦", "<u>").replaceAll("⟧", "</u>");
const plain = (s) => s.replace(FURIGANA, "$1").replace(/[⟦⟧]/g, "").trim();
const kana = (s) => s.replace(FURIGANA, "$2").replace(/[⟦⟧]/g, "").trim();
const MARKER = /[＿_]{2,}|[（(][\s　]*[)）]/gu;

/** "A：" or "ミラー：" starts a new line of dialogue; any other extra line is a wrapped one. */
const SPEAKER = /^[^\s：:]{1,8}[：:]/u;

const LINE = {
  group: /^Bài\s*tập\s*\d*\s*[:：.]\s*(.+)$/iu,
  instruction: /^Hướng\s*dẫn\s*[:：]\s*(.+)$/iu,
  example: /^(?:Ví\s*dụ|例|れい)\s*[:：]\s*(.+)$/iu,
  answer: /^Đáp\s*án\s*[:：]\s*(.+)$/iu,
  note: /^Giải\s*thích\s*[:：]\s*(.+)$/iu,
  choice: /^([A-FＡ-Ｆ])\s*[.．)）]\s*(.+)$/u,
  question: /^([0-9０-９]{1,3})\s*[.．)）]\s*(.+)$/u,
};

function toItem(q) {
  if (q.answer === undefined) return null;
  const note = q.note ? { n: q.note } : {};
  if (q.choices.length > 0) {
    const letter = q.answer.normalize("NFKC").trim().toUpperCase();
    const index = /^[A-F]$/.test(letter)
      ? letter.charCodeAt(0) - "A".charCodeAt(0)
      : q.choices.findIndex((c) => plain(c) === plain(q.answer));
    if (q.choices.length < 2 || index < 0 || index >= q.choices.length) return null;
    return { c: true, h: ruby(q.prompt.replace(MARKER, "（　　）")), o: q.choices.map(ruby), a: index, ...note };
  }
  const boxes = q.answer.split(/\s*[|｜]\s*/u).map((box) => {
    const spellings = box.split(/\s*[/／]\s*/u).filter(Boolean);
    return { k: "sent", keys: [...new Set(spellings.flatMap((s) => [plain(s), kana(s)]))] };
  });
  if (boxes.some((b) => b.keys.length === 0)) return null;
  const prompt = q.prompt.replace(MARKER, "（　　）");
  const markers = prompt.match(/（　　）/gu)?.length ?? 0;
  if (markers > 0 && markers !== boxes.length) return null;
  return { h: ruby(prompt), inline: markers > 0, b: boxes, ...note };
}

function parse(text) {
  const groups = [];
  let q = null;
  const group = () => {
    if (groups.length === 0) groups.push({ title: PART_TITLE, examples: [], questions: [] });
    return groups.at(-1);
  };
  for (const raw of text.normalize("NFC").split(/\r?\n/u)) {
    const line = raw.trim();
    if (!line) continue;
    let m;
    if ((m = LINE.group.exec(line))) {
      groups.push({ title: m[1], examples: [], questions: [] });
      q = null;
    } else if ((m = LINE.instruction.exec(line))) group().instruction = m[1];
    else if ((m = LINE.example.exec(line))) group().examples.push(m[1]);
    else if ((m = LINE.answer.exec(line)) && q) q.answer = m[1];
    else if ((m = LINE.note.exec(line)) && q) q.note = m[1];
    else if ((m = LINE.choice.exec(line)) && q && q.answer === undefined) q.choices.push(m[2]);
    else if ((m = LINE.question.exec(line))) {
      q = { number: m[1], prompt: m[2], choices: [] };
      group().questions.push(q);
    } else if (q && q.answer === undefined && q.choices.length === 0) q.prompt += (SPEAKER.test(line) ? "\n" : "") + line;
  }
  return groups;
}

const bytes = readFileSync(input);
const text = /\.docx$/i.test(input) ? docxText(bytes) : await pdfText(bytes);
if (text.replace(/\s+/gu, "").length < MIN_TEXT_CHARS) {
  console.error("No text found: this looks like a scan. Type it into the template, or have Claude read the pages.");
  process.exit(1);
}

const problems = [];
const slug = path.basename(input).replace(/\.[^.]+$/, "").normalize("NFD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "doc";
const exercises = parse(text).flatMap((g, i) => {
  const items = g.questions.flatMap((q) => {
    const item = toItem(q);
    if (!item) problems.push(`${g.title}, câu ${q.number}: thiếu hoặc sai đáp án`);
    return item ? [item] : [];
  });
  if (items.length === 0) return [];
  return [
    {
      id: `${lesson}-SP-${slug}-${i + 1}`,
      part: PART_ID,
      t: g.title,
      ...(g.instruction ? { i: g.instruction } : {}),
      ...(g.examples.length ? { ex: g.examples.map(ruby) } : {}),
      items,
    },
  ];
});
if (exercises.length === 0) {
  console.error(`No question could be converted.\n${problems.join("\n")}`);
  process.exit(1);
}

// Reuse import-workbook.mjs so readings and grading patterns are built the same way.
const work = mkdtempSync(path.join(tmpdir(), "extra-"));
try {
  const source = path.join(work, "in.json");
  const converted = path.join(work, "out.json");
  writeFileSync(source, JSON.stringify({ lesson, parts: { [PART_ID]: PART_TITLE }, exercises }));
  const importer = fileURLToPath(new URL("./import-workbook.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [importer, source, converted], { encoding: "utf8" });
  if (run.status !== 0) throw new Error(run.stderr);
  const added = JSON.parse(readFileSync(converted, "utf8")).parts[0].groups;

  const workbook = JSON.parse(readFileSync(workbookFile, "utf8"));
  if (workbook.lesson !== lesson) throw new Error(`${workbookFile} is lesson ${workbook.lesson}, not ${lesson}`);
  const part = workbook.parts.find((p) => p.id === PART_ID);
  if (part) {
    const ids = new Set(added.map((g) => g.id));
    part.groups = [...part.groups.filter((g) => !ids.has(g.id)), ...added];
  } else workbook.parts.push({ id: PART_ID, title: PART_TITLE, groups: added });
  writeFileSync(workbookFile, `${JSON.stringify(workbook, null, 2)}\n`);
  console.log(`Added ${added.length} exercises, ${added.reduce((n, g) => n + g.items.length, 0)} questions to ${workbookFile}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (problems.length > 0) console.warn(`Not converted, check these:\n- ${problems.join("\n- ")}`);
