#!/usr/bin/env node
// Convert the teacher's third homework format ("Bai2_BaiTap_Minna.json":
// furigana as 漢字[よみ], parts[].exercises[].questions[] with blanks, picture
// panels and listening tasks) into the input format of import-workbook.mjs.
// Exercise pictures are copied to images/bai-<n>/ beside the output file.
//
// Skipped on purpose, and printed: listening tasks without answers
// (blanks[].answer === null and not free), since they cannot be graded.
//
// Usage: node scripts/convert-bracket-workbook.mjs <lesson> <source.json> <out.json>
//   then: node scripts/import-workbook.mjs <out.json> <folder>/bai-<n>.json
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [lessonArg, input, output] = process.argv.slice(2);
if (!lessonArg || !input || !output) {
  console.error("Usage: node scripts/convert-bracket-workbook.mjs <lesson> <source.json> <out.json>");
  process.exit(1);
}
const lesson = Number(lessonArg);
const src = JSON.parse(readFileSync(input, "utf8"));
const srcDir = path.dirname(input);
const imageDir = path.join(path.dirname(output), "images", `bai-${lesson}`);

/** Kanji (or digits) followed by [reading] → HTML ruby for the importer. */
const BRACKET = /([\u4e00-\u9fff々]+|[0-9０-９]+)\[([^\]]+)\]/gu;
const toRuby = (s) => s.replace(BRACKET, "<ruby>$1<rt>$2</rt></ruby>");
/** Plain text of a key: drop the [reading]. */
const plain = (s) => s.replace(BRACKET, "$1");
/** Kana spelling of a key: use the reading instead of the kanji. */
const kana = (s) => s.replace(BRACKET, "$2");
/** "[tranh 1)] " panel tags: the picture sits above the exercise. */
const PANEL_TAG = /\[tranh [^\]]*\]\s*/gu;
const MARKER = /＿+|（[\s　]+）/gu;
const CHOICES_IN_PARENS = /（([^（）]*、[^（）]*)）/u;

/** Width and height from a PNG header. */
function pngSize(file) {
  const b = readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

function images(e) {
  return (e.images ?? []).map((name) => {
    const from = path.join(srcDir, src.images[name]);
    mkdirSync(imageDir, { recursive: true });
    copyFileSync(from, path.join(imageDir, `${name}.png`));
    return { src: `/workbooks/bai-${lesson}/${name}.png`, ...pngSize(from) };
  });
}

/** Accepted spellings: as written, kana reading, extra accepts, and without the topic は. */
function keys(b) {
  const all = [b.answer, ...(b.accept ?? [])].flatMap((k) => [plain(k), kana(k)]);
  const noTopic = all.filter((k) => /は[ 　]/u.test(k)).map((k) => k.replace(/は[ 　]/u, ""));
  return [...new Set([...all, ...noTopic])];
}

function blank(b) {
  if (b.free) return { k: "req", req: [], model: b.rule };
  return { k: "sent", keys: keys(b) };
}

function item(e, q) {
  const note = q.note ? { n: q.note } : {};
  if (e.type === "choice_inline") {
    const m = CHOICES_IN_PARENS.exec(q.prompt);
    const options = m[1].split("、").map((o) => o.trim());
    const correct = options.findIndex((o) => plain(o) === plain(q.blanks[0].answer));
    if (correct < 0) throw new Error(`${e.id} ${q.no}: answer not among choices`);
    return { c: true, h: toRuby(q.prompt.replace(m[0], "（　　）")), o: options.map(toRuby), a: correct, ...note };
  }
  if (e.type === "matching") {
    const letters = Object.keys(e.choices);
    const correct = letters.indexOf(q.blanks[0].answer);
    return { c: true, h: toRuby(q.prompt), o: letters.map((l) => toRuby(`${l}. ${e.choices[l]}`)), a: correct, ...note };
  }
  let prompt = q.prompt.replace(PANEL_TAG, "").trim();
  const markers = prompt.match(MARKER)?.length ?? 0;
  const inline = markers === q.blanks.length;
  if (!inline) prompt = prompt.replace(/[：:]?\s*＿+\s*$/u, "").trim();
  if (!prompt) prompt = "＿＿";
  return { h: toRuby(prompt), inline: inline || prompt === "＿＿", b: q.blanks.map(blank), ...note };
}

const parts = {};
const exercises = [];
const skipped = [];
for (const p of src.parts) {
  parts[p.id] = p.name;
  for (const e of p.exercises) {
    const gradable = e.questions.every((q) => q.blanks.every((b) => b.answer !== null || b.free));
    if (!gradable) {
      skipped.push(e.id);
      continue;
    }
    exercises.push({
      id: `${lesson}-${e.id}`,
      part: p.id,
      t: e.title,
      ...(e.instruction_vi ? { i: e.instruction_vi } : {}),
      ...(e.examples?.length
        ? { ex: e.examples.map((x) => toRuby(x.panel ? `${x.panel}：${x.text}` : x.text)) }
        : {}),
      ...(e.wordlist?.length ? { w: e.wordlist.map((h) => ({ h: toRuby(h) })) } : {}),
      ...(e.images?.length ? { img: images(e) } : {}),
      items: e.questions.map((q) => item(e, q)),
    });
  }
}
writeFileSync(output, `${JSON.stringify({ lesson, parts, exercises }, null, 2)}\n`);
console.log(`Wrote ${output}: ${exercises.length} exercises. Skipped (no answers): ${skipped.join(", ") || "none"}`);
