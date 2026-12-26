// The homework file the teacher prepares with Claude ("Input_web_bai_tap":
// furigana as HTML <ruby>, short keys) and its conversion into a Workbook
// (furigana as plain notation, see ./furigana.ts). Sentence answers get
// reading-aware patterns, so a student may type each word in kanji or in kana.
// Also run by scripts/import-workbook.mjs: import only npm packages and types here.
import { toHiragana } from "wanakana";
import { z } from "zod";
import type { Blank, Workbook, WorkbookGroup, WorkbookItem } from "./workbook";

const Text = z.string().min(1);
/** Files write flags as true or as 1. */
const Flag = z.union([z.boolean(), z.number()]).nullish();

const SourceBlankSchema = z.object({
  /** x = exact, sent = lenient sentence, req = open answer containing `req`. */
  k: z.enum(["x", "sent", "req"]),
  keys: z.array(Text).nullish(),
  req: z.array(Text).nullish(),
  model: z.string().nullish(),
  pre: z.string().nullish(),
});
export type SourceBlank = z.infer<typeof SourceBlankSchema>;

const SourceItemSchema = z.object({
  /** Prompt; table rows have none. */
  h: z.string().nullish(),
  n: z.string().nullish(),
  /** Choice question: options and the index of the right one. */
  c: Flag,
  o: z.array(Text).nullish(),
  /** True/false question; `a` is then whether the sentence is true. */
  tf: Flag,
  a: z.union([z.number().int(), z.boolean()]).nullish(),
  /** Row of a conjugation table. */
  conj: Flag,
  cells: z.array(z.object({ g: z.string().nullish(), b: SourceBlankSchema.nullish() })).nullish(),
  inline: Flag,
  b: z.array(SourceBlankSchema).nullish(),
});
export type SourceItem = z.infer<typeof SourceItemSchema>;

/** A picture by its name in the uploaded file, or already placed under /public. */
const SourceImageSchema = z.union([
  Text,
  z.object({ src: Text, width: z.number().int().positive(), height: z.number().int().positive() }),
]);
export type SourceImage = z.infer<typeof SourceImageSchema>;

const SourceExerciseSchema = z.object({
  id: Text,
  part: Text,
  t: Text,
  i: z.string().nullish(),
  ex: z.array(z.string()).nullish(),
  w: z.array(z.object({ h: Text, s: Flag })).nullish(),
  cols: z.array(z.string()).nullish(),
  img: z.array(SourceImageSchema).nullish(),
  items: z.array(SourceItemSchema).min(1),
});
export type SourceExercise = z.infer<typeof SourceExerciseSchema>;

export const WorkbookSourceSchema = z.object({
  lesson: z.number().int().positive(),
  /** Part titles by id, in the order they are shown. */
  parts: z.record(Text, Text),
  exercises: z.array(SourceExerciseSchema).min(1),
});
export type WorkbookSource = z.infer<typeof WorkbookSourceSchema>;

/** One word from the tokenizer (kuromoji); `reading` is katakana, "*" when unknown. */
export interface Token {
  surface_form: string;
  reading?: string;
}
export type Tokenize = (text: string) => Token[];
export type PlacedImage = NonNullable<WorkbookGroup["images"]>[number];

const RUBY = /<ruby>([^<]*)<rt>([^<]*)<\/rt><\/ruby>/gu;
const KANJI_RUN = /([\u4e00-\u9fff々]+)/u;

/** Readings that kuromoji gets wrong in textbook sentences. */
const READING_OVERRIDES: Record<string, string[]> = {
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

/** Wrong furigana seen in the teacher's files, with the reading each one should have. */
const KNOWN_MISREADINGS: [RegExp, string][] = [
  [/([0-9０-９])<ruby>時<rt>とき<\/rt>/gu, "$1<ruby>時<rt>じ</rt>"],
  [/お<ruby>金<rt>きん<\/rt>/gu, "お<ruby>金<rt>かね</rt>"],
  [/<ruby>乗<rt>じょう<\/rt><\/ruby>(?=[ぁ-ん])/gu, "<ruby>乗<rt>の</rt></ruby>"],
  [/<ruby>去<rt>きょ<\/rt><\/ruby><ruby>年<rt>とし<\/rt>/gu, "<ruby>去年<rt>きょねん</rt>"],
];

function fixReadings(source: WorkbookSource): WorkbookSource {
  const text = KNOWN_MISREADINGS.reduce((t, [wrong, right]) => t.replace(wrong, right), JSON.stringify(source));
  return WorkbookSourceSchema.parse(JSON.parse(text));
}

/** HTML ruby / underline to furigana notation; any other tag is dropped. */
function toNotation(html: string): string {
  return html
    .replace(RUBY, "{$1|$2}")
    .replace(/<u>/gu, "[[")
    .replace(/<\/u>/gu, "]]")
    .replace(/<[^>]+>/gu, "")
    .replace(/&nbsp;/gu, " ")
    .replace(/&amp;/gu, "&");
}

/** Every kanji → reading pair the teacher wrote as furigana in this file. */
function rubyReadings(source: WorkbookSource): Map<string, Set<string>> {
  const readings = new Map<string, Set<string>>();
  for (const [, text, reading] of JSON.stringify(source).matchAll(RUBY)) {
    readings.set(text, (readings.get(text) ?? new Set()).add(reading));
  }
  return readings;
}

/** Plain text, or kanji with the readings it may be typed in. */
interface Piece {
  text: string;
  readings?: string[];
}

const escapeRegExp = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** Split one token into kana text and kanji pieces with their readings. */
function tokenPieces({ surface_form: surface, reading: katakana }: Token): Piece[] {
  const reading = katakana && katakana !== "*" ? toHiragana(katakana) : null;
  const parts = surface.split(KANJI_RUN).filter(Boolean);
  if (!parts.some((p) => KANJI_RUN.test(p))) return [{ text: surface }];
  const shape = parts.map((p) => (KANJI_RUN.test(p) ? "(.+?)" : escapeRegExp(toHiragana(p)))).join("");
  const match = reading ? new RegExp(`^${shape}$`, "u").exec(reading) : null;
  if (!match) return [{ text: surface, readings: reading ? [reading] : [] }];
  let next = 1;
  return parts.map((p) => (KANJI_RUN.test(p) ? { text: p, readings: [match[next++]] } : { text: p }));
}

const renderPattern = (pieces: Piece[]) =>
  pieces.map((p) => (p.readings?.length ? `{${p.text}|${p.readings.join("|")}}` : p.text)).join("");

/**
 * Reading-aware patterns for a sentence key, e.g. "{お金|おかね}が{足|た}りない".
 * Two variants: kanji split per word (so mixed kanji/kana input works) and
 * adjacent kanji merged (so readings like 一人 → ひとり work).
 */
function patternMaker(tokenize: Tokenize, known: ReadonlyMap<string, ReadonlySet<string>>) {
  const withKnown = (piece: Piece): Piece =>
    piece.readings
      ? {
          text: piece.text,
          readings: [
            ...new Set([...piece.readings, ...(known.get(piece.text) ?? []), ...(READING_OVERRIDES[piece.text] ?? [])]),
          ],
        }
      : piece;
  return (key: string): string[] => {
    const pieces = tokenize(key).flatMap(tokenPieces);
    const merged: Piece[] = [];
    for (const piece of pieces) {
      const prev = merged.at(-1);
      if (piece.readings && prev?.readings) {
        const both = prev.readings.length && piece.readings.length ? [prev.readings[0] + piece.readings[0]] : [];
        merged[merged.length - 1] = { text: prev.text + piece.text, readings: both };
      } else merged.push(piece);
    }
    return [...new Set([renderPattern(pieces.map(withKnown)), renderPattern(merged.map(withKnown))])];
  };
}

/** Turn a homework file into a workbook. `placeImage` says where each picture is served from. */
export function buildWorkbook(
  raw: WorkbookSource,
  tokenize: Tokenize,
  placeImage: (image: SourceImage) => PlacedImage,
): Workbook {
  const source = fixReadings(raw);
  const patterns = patternMaker(tokenize, rubyReadings(source));

  function blank(b: SourceBlank): Blank {
    const prefix = b.pre ? { prefix: b.pre } : {};
    const keys = b.keys ?? [];
    switch (b.k) {
      case "x":
        return { mode: "exact", keys, ...prefix };
      case "sent":
        return { mode: "sentence", keys, patterns: [...new Set(keys.flatMap(patterns))], ...prefix };
      case "req":
        // An empty `req` (free answer) accepts any non-empty answer; `model` shows a sample.
        return { mode: "contains", keys: [], required: b.req ?? [], ...(b.model ? { model: b.model } : {}), ...prefix };
    }
  }

  function item(it: SourceItem, id: string): WorkbookItem {
    const prompt = toNotation(it.h ?? "");
    const note = it.n ? { note: it.n } : {};
    if (it.c) {
      return { id, kind: "choice", prompt, choices: (it.o ?? []).map(toNotation), correctIndex: Number(it.a ?? -1), ...note };
    }
    if (it.tf) return { id, kind: "choice", prompt, choices: ["○", "×"], correctIndex: it.a ? 0 : 1, ...note };
    if (it.conj) {
      return {
        id,
        kind: "table",
        cells: (it.cells ?? []).map((c) => (c.b ? { blank: blank(c.b) } : { given: toNotation(c.g ?? "") })),
      };
    }
    return { id, kind: "blanks", prompt, inline: Boolean(it.inline), blanks: (it.b ?? []).map(blank), ...note };
  }

  const group = (e: SourceExercise): WorkbookGroup => ({
    id: e.id,
    title: e.t,
    ...(e.i ? { instruction: e.i } : {}),
    ...(e.ex?.length ? { examples: e.ex.map(toNotation) } : {}),
    ...(e.w?.length ? { wordBox: e.w.map((w) => ({ text: toNotation(w.h), used: Boolean(w.s) })) } : {}),
    ...(e.cols?.length ? { columns: e.cols } : {}),
    ...(e.img?.length ? { images: e.img.map(placeImage) } : {}),
    items: e.items.map((it, i) => item(it, `${e.id}-${i + 1}`)),
  });

  return {
    id: `bai-${source.lesson}`,
    lesson: source.lesson,
    title: `Bài ${source.lesson}`,
    parts: Object.entries(source.parts)
      .map(([id, title]) => ({ id, title, groups: source.exercises.filter((e) => e.part === id).map(group) }))
      .filter((p) => p.groups.length > 0),
  };
}
