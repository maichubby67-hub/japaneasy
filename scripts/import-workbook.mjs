#!/usr/bin/env node
// Convert the teacher's homework JSON (furigana as HTML <ruby>) into a
// workbook data file for /de-thi (furigana as plain notation, see
// src/domain/furigana.ts). Sentence answers get reading-aware patterns built
// with kuromoji, so a student may type each word in kanji or in kana.
// Check readings in the output by hand: the source files have had wrong
// furigana before (e.g. 時 read as とき).
//
// Usage: node scripts/import-workbook.mjs <input.json> <output.json>
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import kuromoji from "kuromoji";
import { toHiragana } from "wanakana";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: node scripts/import-workbook.mjs <input.json> <output.json>");
  process.exit(1);
}

const src = JSON.parse(readFileSync(input, "utf8"));
const require = createRequire(import.meta.url);
const dicPath = path.join(path.dirname(require.resolve("kuromoji/package.json")), "dict");

const RUBY = /<ruby>([^<]*)<rt>([^<]*)<\/rt><\/ruby>/g;

/** Readings that kuromoji gets wrong in textbook sentences. */
const READING_OVERRIDES = {
  来: ["き", "く", "こ"],
  一人: ["ひとり"],
  二人: ["ふたり"],
  日本: ["にほん"],
  日本人: ["にほんじん"],
  何: ["なに", "なん"],
  何日: ["なんにち"],
  何日本: ["なんにちほん"],
  人: ["ひと", "にん", "じん"],
  時: ["じ", "とき"],
  今日: ["きょう"],
  明日: ["あした"],
  上手: ["じょうず"],
  下手: ["へた"],
};

/** HTML ruby / underline to furigana notation; any other tag is dropped. */
function ja(html) {
  if (html === undefined || html === null) return undefined;
  return html
    .replace(RUBY, "{$1|$2}")
    .replace(/<u>/g, "[[")
    .replace(/<\/u>/g, "]]")
    .replace(/<s>(.*?)<\/s>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/** Every kanji → reading pair the teacher wrote as furigana in this file. */
function collectRuby(node, dict) {
  if (typeof node === "string") {
    for (const m of node.matchAll(RUBY)) {
      if (!dict.has(m[1])) dict.set(m[1], new Set());
      dict.get(m[1]).add(m[2]);
    }
  } else if (Array.isArray(node)) node.forEach((n) => collectRuby(n, dict));
  else if (node && typeof node === "object") Object.values(node).forEach((n) => collectRuby(n, dict));
  return dict;
}

const tokenizer = await new Promise((resolve, reject) =>
  kuromoji.builder({ dicPath }).build((err, t) => (err ? reject(err) : resolve(t))),
);
const rubyDict = collectRuby(src, new Map());

const KANJI = /[\u4e00-\u9fff々]/u;
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Split one token into kana text and kanji pieces with their readings. */
function tokenPieces(surface, reading) {
  const parts = surface.split(/([\u4e00-\u9fff々]+)/u).filter(Boolean);
  if (!parts.some((x) => KANJI.test(x))) return [{ text: surface }];
  const re = new RegExp(
    `^${parts.map((x) => (KANJI.test(x) ? "(.+?)" : escape(toHiragana(x)))).join("")}$`,
    "u",
  );
  const m = reading && re.exec(reading);
  if (!m) return [{ text: surface, readings: reading ? [reading] : [] }];
  let g = 1;
  return parts.map((x) => (KANJI.test(x) ? { text: x, readings: [m[g++]] } : { text: x }));
}

function withKnownReadings(piece) {
  if (!piece.readings) return piece;
  const all = new Set([
    ...piece.readings,
    ...(rubyDict.get(piece.text) ?? []),
    ...(READING_OVERRIDES[piece.text] ?? []),
  ]);
  return { text: piece.text, readings: [...all] };
}

const render = (pieces) =>
  pieces
    .map((p) => (p.readings?.length ? `{${p.text}|${p.readings.join("|")}}` : p.text))
    .join("");

/**
 * Reading-aware patterns for a sentence key, e.g. "{お金|おかね}が{足|た}りない".
 * Two variants: kanji split per word (so mixed kanji/kana input works) and
 * adjacent kanji merged (so readings like 一人 → ひとり work).
 */
function patterns(key) {
  const pieces = tokenizer.tokenize(key).flatMap((t) =>
    tokenPieces(t.surface_form, t.reading && t.reading !== "*" ? toHiragana(t.reading) : null),
  );
  const split = pieces.map(withKnownReadings);
  const merged = [];
  for (const p of pieces) {
    const prev = merged.at(-1);
    if (p.readings && prev?.readings) {
      const both = prev.readings.length && p.readings.length ? [prev.readings[0] + p.readings[0]] : [];
      merged[merged.length - 1] = { text: prev.text + p.text, readings: both };
    } else merged.push({ ...p });
  }
  return [...new Set([render(split), render(merged.map(withKnownReadings))])];
}

function blank(b) {
  const prefix = b.pre ? { prefix: b.pre } : {};
  switch (b.k) {
    case "x":
      return { mode: "exact", keys: b.keys, ...prefix };
    case "sent":
      return { mode: "sentence", keys: b.keys, patterns: [...new Set(b.keys.flatMap(patterns))], ...prefix };
    case "req":
      // An empty `req` (free answer) accepts any non-empty answer; `model` shows a sample.
      return { mode: "contains", keys: [], required: b.req, ...(b.model ? { model: b.model } : {}), ...prefix };
    default:
      throw new Error(`Unknown blank kind ${b.k}`);
  }
}

function item(it, id) {
  const note = it.n ? { note: it.n } : {};
  if (it.c) return { id, kind: "choice", prompt: ja(it.h), choices: it.o.map(ja), correctIndex: it.a, ...note };
  if (it.tf) return { id, kind: "choice", prompt: ja(it.h), choices: ["○", "×"], correctIndex: it.a ? 0 : 1, ...note };
  if (it.conj) {
    return {
      id,
      kind: "table",
      cells: it.cells.map((c) => (c.b ? { blank: blank(c.b) } : { given: ja(c.g) })),
    };
  }
  return { id, kind: "blanks", prompt: ja(it.h), inline: Boolean(it.inline), blanks: it.b.map(blank), ...note };
}

function group(e) {
  return {
    id: e.id,
    title: e.t,
    ...(e.i ? { instruction: e.i } : {}),
    ...(e.ex?.length ? { examples: e.ex.map(ja) } : {}),
    ...(e.w?.length ? { wordBox: e.w.map((w) => ({ text: ja(w.h), used: Boolean(w.s) })) } : {}),
    ...(e.cols ? { columns: e.cols } : {}),
    ...(e.img?.length ? { images: e.img } : {}),
    items: e.items.map((it, i) => item(it, `${e.id}-${i + 1}`)),
  };
}

const parts = Object.entries(src.parts).map(([id, title]) => ({
  id,
  title,
  groups: src.exercises.filter((e) => e.part === id).map(group),
}));

const workbook = { id: `bai-${src.lesson}`, lesson: src.lesson, title: `Bài ${src.lesson}`, parts };
writeFileSync(output, `${JSON.stringify(workbook, null, 2)}\n`);
console.log(`Wrote ${output}: ${parts.map((p) => `${p.id}=${p.groups.length}`).join(", ")}`);
