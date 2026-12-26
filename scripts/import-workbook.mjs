#!/usr/bin/env node
// Convert a homework file into a workbook data file for src/data/workbooks.
// The teacher's import page does the same in the browser and needs no commit;
// the rules live in src/domain/workbook-source.ts.
// Check readings in the output by hand: the source files have had wrong
// furigana before (e.g. 時 read as とき).
//
// Usage: node scripts/import-workbook.mjs <input.json> <output.json>
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import kuromoji from "kuromoji";
import { buildWorkbook, WorkbookSourceSchema } from "../src/domain/workbook-source.ts";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: node scripts/import-workbook.mjs <input.json> <output.json>");
  process.exit(1);
}

const require = createRequire(import.meta.url);
const dicPath = path.join(path.dirname(require.resolve("kuromoji/package.json")), "dict");
const tokenizer = await new Promise((resolve, reject) =>
  kuromoji.builder({ dicPath }).build((err, t) => (err ? reject(err) : resolve(t))),
);

function placeImage(image) {
  if (typeof image === "string") throw new Error(`Picture ${image} has no path under /public`);
  return image;
}

const source = WorkbookSourceSchema.parse(JSON.parse(readFileSync(input, "utf8")));
const workbook = buildWorkbook(source, (text) => tokenizer.tokenize(text), placeImage);
writeFileSync(output, `${JSON.stringify(workbook, null, 2)}\n`);
console.log(`Wrote ${output}: ${workbook.parts.map((p) => `${p.id}=${p.groups.length}`).join(", ")}`);
