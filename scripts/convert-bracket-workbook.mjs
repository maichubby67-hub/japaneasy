#!/usr/bin/env node
// Convert the teacher's "漢字[よみ]" homework file into the input of
// import-workbook.mjs and copy its pictures to public/workbooks/bai-<n>/.
// The rules live in src/domain/workbook-bracket.ts.
//
// Usage: node scripts/convert-bracket-workbook.mjs <lesson> <source.json> <out.json>
//   then: node scripts/import-workbook.mjs <out.json> src/data/workbooks/bai-<n>.json
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BracketWorkbookSchema, fromBracketWorkbook } from "../src/domain/workbook-bracket.ts";

const [lessonArg, input, output] = process.argv.slice(2);
if (!lessonArg || !input || !output) {
  console.error("Usage: node scripts/convert-bracket-workbook.mjs <lesson> <source.json> <out.json>");
  process.exit(1);
}
const lesson = Number(lessonArg);
const publicDir = path.join("public", "workbooks", `bai-${lesson}`);

/** Copy a PNG next to the site's files; its size is in the PNG header. */
function place(file) {
  const from = path.join(path.dirname(input), file);
  const name = path.basename(file);
  mkdirSync(publicDir, { recursive: true });
  copyFileSync(from, path.join(publicDir, name));
  const png = readFileSync(from);
  return { src: `/workbooks/bai-${lesson}/${name}`, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

const bracket = BracketWorkbookSchema.parse(JSON.parse(readFileSync(input, "utf8")));
const { source, skipped } = fromBracketWorkbook(lesson, bracket);
const exercises = source.exercises.map((e) => (e.img ? { ...e, img: e.img.map(place) } : e));
writeFileSync(output, `${JSON.stringify({ ...source, exercises }, null, 2)}\n`);
console.log(`Wrote ${output}: ${exercises.length} exercises. Skipped (no answers): ${skipped.join(", ") || "none"}`);
