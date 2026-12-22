#!/usr/bin/env node
// Convert a homework JSON file (the teacher's input format, furigana as HTML
// <ruby>) into a workbook data file for /de-thi (furigana as plain notation,
// see src/domain/furigana.ts). Review and fix the output by hand afterwards:
// add Japanese group instructions and check readings.
//
// Usage: node scripts/import-workbook.mjs <input.json> <output.json>
import { readFileSync, writeFileSync } from "node:fs";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: node scripts/import-workbook.mjs <input.json> <output.json>");
  process.exit(1);
}

const src = JSON.parse(readFileSync(input, "utf8"));

/** HTML ruby / underline to furigana notation; any other tag is dropped. */
function ja(html, fallback) {
  const s = html ?? fallback;
  if (s === undefined) return undefined;
  return s
    .replace(/<ruby>([^<]*)<rt>([^<]*)<\/rt><\/ruby>/g, "{$1|$2}")
    .replace(/<u>/g, "[[")
    .replace(/<\/u>/g, "]]")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function question(item) {
  const base = { id: item.id };
  const note = item.note_vi ? { note: item.note_vi } : {};
  const prompt = ja(item.html, item.q);
  switch (item.type) {
    case "choice":
      return {
        ...base,
        kind: "choice",
        prompt,
        choices: item.options_html ? item.options_html.map((o) => ja(o)) : item.options,
        correctIndex: item.answer_index,
        ...note,
      };
    case "tf":
      return { ...base, kind: "choice", prompt, choices: ["○", "×"], correctIndex: item.answer ? 0 : 1, ...note };
    case "transform":
      return {
        ...base,
        kind: "text",
        prompt,
        blanks: [item.answers],
        ...(item.reply ? { reply: ja(item.reply_html, item.reply) } : {}),
        ...note,
      };
    case "fill":
    case "conj":
      return { ...base, kind: "text", prompt, blanks: item.blanks, ...note };
    case "open":
      return { ...base, kind: "open", prompt, model: item.model, ...note };
    default:
      throw new Error(`Unknown question type ${item.type} (${item.id})`);
  }
}

function groups(items) {
  const out = [];
  for (const item of items) {
    const last = out.at(-1);
    if (last && last.id === item.g) last.questions.push(question(item));
    else out.push({ id: item.g, questions: [question(item)] });
  }
  return out;
}

function splitTitle(title) {
  const m = /^(.*?)\s*\((.*)\)\s*$/.exec(title);
  return m ? { title: m[1], source: m[2] } : { title };
}

const parts = src.sections.map((s) => ({ id: s.id, ...splitTitle(s.title), groups: groups(s.items) }));

if (src.kanji) {
  parts.push({
    id: "kanji",
    title: "漢字",
    source: src.kanji.lesson,
    groups: [
      {
        id: "kanji-reading",
        questions: src.kanji.typing_kanji_to_hira.map((t) => ({
          id: `kanji-${t.id}`,
          kind: "text",
          prompt: ja(t.sentence_html),
          blanks: [t.answers],
        })),
      },
      {
        id: "kanji-writing",
        questions: src.kanji.choice_hira_to_kanji.map((c) => ({
          id: `kanji-${c.id}`,
          kind: "choice",
          prompt: ja(c.sentence_html),
          choices: c.options,
          correctIndex: c.answer_index,
          ...(c.explanation_vi ? { note: c.explanation_vi } : {}),
        })),
      },
    ],
  });
}

const workbook = { id: `bai-${src.lesson}`, lesson: src.lesson, title: `Bài ${src.lesson}`, parts };
writeFileSync(output, `${JSON.stringify(workbook, null, 2)}\n`);
console.log(`Wrote ${output}: ${parts.length} parts`);
