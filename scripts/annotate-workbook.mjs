#!/usr/bin/env node
// Complete the reading help in a workbook data file, in the notation of
// src/domain/furigana.ts:
//   - furigana on every kanji outside the kanji part, also on the answer keys
//     (`keyText`). Furigana already in the file is never changed.
//   - romaji under every Japanese word, up to lesson LAST_ROMAJI_LESSON.
// In the kanji part a word without furigana is what the question asks, so it
// gets neither. Safe to run again after editing a file by hand.
// Check the printed readings: kuromoji picks one reading per word.
//
// Usage: node scripts/annotate-workbook.mjs <workbook.json>...
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { toHiragana, toRomaji } from "wanakana";
import { KANJI, tokenizer, tokenPieces } from "./japanese.mjs";

export const LAST_ROMAJI_LESSON = 8;
const KANJI_PART = "kj";

const NOTATION = /\[\[|\]\]|《|\|[^|》{}]+》|\{([^{}|]+)\|([^{}|]+)\}/gu;
const KANJI_RUN = /[\u4e00-\u9fff々]+/gu;
const JAPANESE_RUN = /[ぁ-ゖァ-ヺー\u4e00-\u9fff々]+/gu;
const HAS_KANA = /[ぁ-ゖァ-ヺ]/u;

/** Kana that kuromoji cuts up wrongly: numbers with a counter, and あのう. */
const KANA_WORD = /^(?:あのう|(?:いち|いっ|に|さん|よん|よ|し|ご|ろく|ろっ|なな|しち|はち|はっ|きゅう|く|じゅう|じゅっ|ひゃく|びゃく|ぴゃく|せん|ぜん|まん)+(?:さい|えん|じ))$/u;

/** 何 is なん alone and before these sounds, else なに. */
const NAN_BEFORE = /^(?:$|[^ぁ-ゖ\u4e00-\u9fff]|[でとのだ]|じ|よう|さい|がつ|にち|ばん|人|時|歳|月|日|番|曜|分|年|回|枚|階|冊|本|台|課)/u;
/** Readings kuromoji gets wrong, by the text before and after the kanji. */
const CONTEXT_READINGS = [
  { kanji: "来", before: /$/u, after: /^(?:ら|な|い|よ)/u, reading: "こ" },
  { kanji: "人", before: /(?:[0-9０-９]|何)$/u, after: /^/u, reading: "にん" },
  { kanji: "形", before: /(?:ます|て|た|ない|う|辞書|可能|意志|命令|禁止|条件|受身|使役|普通)$/u, after: /^/u, reading: "けい" },
];
/** Particles written with a kana that is read differently. */
const PARTICLE_ROMAJI = { は: "wa", へ: "e", を: "o", には: "ni wa", では: "de wa", とは: "to wa", への: "e no" };
/** Verb endings that kuromoji cuts off; they stay in one word with the verb. */
const COPULA = new Set(["です", "だ", "じゃ"]);
const JOINING_PARTICLES = new Set(["て", "で", "ながら", "ば", "ちゃ", "たり", "だり"]);
const PERSON_SUFFIX = new Set(["さん", "ちゃん", "くん", "さま"]);

/** Notation to plain text plus what it said about each position. */
function parse(source) {
  let text = "";
  let last = 0;
  const rubies = [];
  const marks = [];
  for (const m of source.matchAll(NOTATION)) {
    text += source.slice(last, m.index);
    last = m.index + m[0].length;
    if (m[1]) {
      rubies.push({ start: text.length, end: text.length + m[1].length, reading: m[2] });
      text += m[1];
    } else if (m[0] === "[[" || m[0] === "]]") marks.push({ at: text.length, mark: m[0] });
  }
  return { text: text + source.slice(last), rubies, marks };
}

/** Tokens of the Japanese runs of a text, with their position. In the kanji part a run also ends at an underline. */
function tokensOf({ text, marks }, isKanjiPart) {
  const cuts = isKanjiPart ? marks.map((m) => m.at) : [];
  return [...text.matchAll(JAPANESE_RUN)].flatMap((match) => {
    const runEnd = match.index + match[0].length;
    const edges = [match.index, ...cuts.filter((c) => c > match.index && c < runEnd), runEnd];
    return edges.slice(1).flatMap((end, i) => {
      const start = edges[i];
      const run = text.slice(start, end);
      // The word in question is written in kana, which kuromoji would cut up.
      const isAsked = isKanjiPart && (run === text || marks.some((m) => m.mark === "[[" && m.at === start));
      if (KANA_WORD.test(run) || (isAsked && !KANJI.test(run))) {
        return [{ surface_form: run, pos: "名詞", start, end, startsRun: true }];
      }
      let at = start;
      return tokenizer.tokenize(run).flatMap(splitGreeting).map((t) => {
        const token = { ...t, start: at, end: at + t.surface_form.length, startsRun: at === start };
        at = token.end;
        return token;
      });
    });
  });
}

/** ありがとうございます is one token, but two words. */
function splitGreeting(token) {
  const m = /^(.+)(ございます|ございました)$/u.exec(token.surface_form);
  return m ? [{ ...token, surface_form: m[1] }, { ...token, surface_form: m[2], pos: "動詞" }] : [token];
}

/** Readings written as furigana in the workbook, by kanji. Answer patterns do not count: they list alternatives. */
function collectReadings(node, known = new Map()) {
  if (typeof node === "string") {
    for (const m of node.matchAll(NOTATION)) {
      if (m[1]) known.set(m[1], (known.get(m[1]) ?? new Set()).add(m[2]));
    }
  } else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) if (key !== "patterns") collectReadings(value, known);
  }
  return known;
}

function missingRubies({ text, rubies }, tokens, known) {
  const covered = (start, end) => rubies.some((r) => r.start < end && start < r.end);
  const found = [];
  const add = (start, piece, guess) => {
    const readings = known.get(piece);
    let reading = guess;
    if (piece === "何") reading = NAN_BEFORE.test(text.slice(start + 1)) ? "なん" : "なに";
    else if (readings && !readings.has(guess) && readings.size === 1) [reading] = readings;
    const rule = CONTEXT_READINGS.find(
      (r) => r.kanji === piece && r.before.test(text.slice(0, start)) && r.after.test(text.slice(start + piece.length)),
    );
    if (rule) reading = rule.reading;
    if (reading) found.push({ start, end: start + piece.length, reading });
  };
  for (const m of text.matchAll(KANJI_RUN)) {
    const readings = known.get(m[0]);
    if (m[0].length > 1 && readings?.size === 1 && !covered(m.index, m.index + m[0].length)) add(m.index, m[0]);
  }
  const taken = (start, end) => covered(start, end) || found.some((r) => r.start < end && start < r.end);
  for (const t of tokens) {
    const reading = t.reading && t.reading !== "*" ? toHiragana(t.reading) : undefined;
    let at = t.start;
    for (const piece of tokenPieces(t.surface_form, reading)) {
      const end = at + piece.text.length;
      if (piece.readings && !taken(at, end)) add(at, piece.text, piece.readings[0]);
      at = end;
    }
  }
  return found;
}

function joinsPrevious(token, prev) {
  if (!prev || token.startsRun) return false;
  const { pos, pos_detail_1: detail, surface_form: surface, basic_form: basic } = token;
  if (prev.pos === "接頭詞") return true;
  if (pos === "助動詞") {
    if (COPULA.has(basic) || COPULA.has(surface)) return false;
    return prev.pos !== "助詞" && prev.pos !== "名詞";
  }
  if (pos === "助詞") return JOINING_PARTICLES.has(surface) && ["動詞", "形容詞", "助動詞"].includes(prev.pos);
  return detail === "接尾" || (pos === "動詞" && detail === "非自立" && prev.surface_form.endsWith("っ"));
}

/** Words that get romaji, as [start, end, romaji]. */
function romajiWords({ text, marks }, rubies, tokens) {
  const words = [];
  for (const [i, t] of tokens.entries()) {
    const word = words.at(-1);
    const insideRuby = rubies.some((r) => r.start < t.start && t.start < r.end);
    if (word && (insideRuby || joinsPrevious(t, tokens[i - 1]))) {
      word.end = t.end;
      word.tokens.push(t);
    } else words.push({ start: t.start, end: t.end, tokens: [t] });
  }
  const isBare = (at) => KANJI.test(text[at] ?? "") && !rubies.some((r) => r.start <= at && at < r.end);
  return words.flatMap(({ start, end, tokens: own }) => {
    let romaji = "";
    if (own.length === 1 && !isBare(start) && (own[0].pos === "助詞" || end - start === 1)) romaji = PARTICLE_ROMAJI[text.slice(start, end)] ?? "";
    if (!romaji) {
      let kana = "";
      for (let at = start; at < end; ) {
        const ruby = rubies.find((r) => r.start === at);
        const token = own.find((t) => t.start === at);
        if (kana && token && PERSON_SUFFIX.has(token.surface_form)) kana += "-";
        kana += ruby ? ruby.reading : text[at];
        at = ruby ? ruby.end : at + 1;
      }
      // A kanji without a reading is the question itself.
      if (KANJI.test(kana) || (isBare(start - 1) && !marks.some((m) => m.at === start))) return [];
      romaji = toRomaji(kana);
    }
    return HAS_KANA.test(romaji) || !romaji ? [] : [{ start, end, romaji }];
  });
}

function annotator(workbook, onNewReading) {
  const known = collectReadings(workbook.parts);
  const withRomaji = workbook.lesson <= LAST_ROMAJI_LESSON;
  return (source, isKanjiPart = false) => {
    const parsed = parse(source);
    const { text, marks } = parsed;
    const tokens = tokensOf(parsed, isKanjiPart);
    const added = isKanjiPart ? [] : missingRubies(parsed, tokens, known);
    for (const r of added) onNewReading?.(text.slice(r.start, r.end), r.reading, text);
    const rubies = [...parsed.rubies, ...added].sort((a, b) => a.start - b.start);
    const words = withRomaji ? romajiWords(parsed, rubies, tokens) : [];

    let out = "";
    for (let at = 0; at <= text.length; ) {
      const word = words.find((w) => w.end === at);
      if (word) out += `|${word.romaji}》`;
      out += marks.filter((m) => m.at === at).map((m) => m.mark).join("");
      if (words.some((w) => w.start === at)) out += "《";
      const ruby = rubies.find((r) => r.start === at);
      out += ruby ? `{${text.slice(at, ruby.end)}|${ruby.reading}}` : (text[at] ?? "");
      at = ruby ? ruby.end : at + 1;
    }
    return out;
  };
}

/** Titles are shown as plain text, without room for readings: kana instead of kanji. */
const inKana = (annotated) => annotated.replace(NOTATION, (_, kanji, reading) => (kanji ? reading : ""));

/** A copy of the workbook with furigana and romaji filled in. */
export function annotateWorkbook(workbook, onNewReading) {
  const ja = annotator(workbook, onNewReading);
  const title = (t) => (KANJI.test(t) ? inKana(ja(t)) : t);
  return {
    ...workbook,
    parts: workbook.parts.map((part) => {
      const isKanji = part.id === KANJI_PART;
      const text = (t) => ja(t, isKanji);
      const optional = (key, value, map) => (value === undefined ? {} : { [key]: map(value) });
      const blank = ({ keyText: old, ...b }) => {
        const key = b.mode === "contains" ? (b.model ?? b.required?.join(" … ") ?? "") : b.keys[0];
        const keyText = text(old && parse(old).text === key ? old : key);
        return {
          ...b,
          ...(keyText === key ? {} : { keyText }),
          ...optional("prefix", b.prefix, text),
        };
      };
      const item = (it) => {
        if (it.kind === "table") {
          return { ...it, cells: it.cells.map((c) => ("given" in c ? { given: text(c.given) } : { blank: blank(c.blank) })) };
        }
        return {
          ...it,
          prompt: text(it.prompt),
          ...(it.kind === "choice" ? { choices: it.choices.map(text) } : { blanks: it.blanks.map(blank) }),
          ...optional("note", it.note, text),
        };
      };
      return {
        ...part,
        title: title(part.title),
        groups: part.groups.map((g) => ({
          ...g,
          title: title(g.title),
          ...optional("instruction", g.instruction, text),
          ...optional("examples", g.examples, (list) => list.map(text)),
          ...optional("wordBox", g.wordBox, (list) => list.map((w) => ({ ...w, text: text(w.text) }))),
          ...optional("columns", g.columns, (list) => list.map(text)),
          items: g.items.map(item),
        })),
      };
    }),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error("Usage: node scripts/annotate-workbook.mjs <workbook.json>...");
    process.exit(1);
  }
  for (const file of files) {
    const seen = new Map();
    const workbook = annotateWorkbook(JSON.parse(readFileSync(file, "utf8")), (kanji, reading, context) => {
      const key = `${kanji}=${reading}`;
      seen.set(key, (seen.get(key) ?? new Set()).add(context));
    });
    writeFileSync(file, `${JSON.stringify(workbook, null, 2)}\n`);
    console.log(`${file}: ${seen.size} new readings`);
    for (const [key, contexts] of seen) console.log(`  ${key}\t${[...contexts].slice(0, 3).join("  /  ")}`);
  }
}
