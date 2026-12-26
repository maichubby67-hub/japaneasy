// The teacher's other homework file ("Bai2_BaiTap_Minna.json": furigana as
// 漢字[よみ], parts[].exercises[].questions[] with blanks and picture panels),
// converted into the format of ./workbook-source.ts.
// Also run by scripts/convert-bracket-workbook.mjs: import only npm packages and types here.
import { z } from "zod";
import type { SourceBlank, SourceExercise, SourceItem, WorkbookSource } from "./workbook-source";

const Text = z.string().min(1);

const BracketBlankSchema = z.object({
  /** null: the answer is still missing, e.g. a listening task without its key. */
  answer: z.string().nullish(),
  accept: z.array(Text).nullish(),
  /** Any answer counts. */
  free: z.boolean().nullish(),
  rule: z.string().nullish(),
});
type BracketBlank = z.infer<typeof BracketBlankSchema>;

const BracketQuestionSchema = z.object({
  no: z.union([z.string(), z.number()]).nullish(),
  prompt: z.string(),
  blanks: z.array(BracketBlankSchema).min(1),
  note: z.string().nullish(),
});
type BracketQuestion = z.infer<typeof BracketQuestionSchema>;

const BracketExerciseSchema = z.object({
  id: Text,
  title: Text,
  type: z.string().nullish(),
  instruction_vi: z.string().nullish(),
  examples: z.array(z.object({ panel: z.string().nullish(), text: z.string() })).nullish(),
  wordlist: z.array(Text).nullish(),
  images: z.array(Text).nullish(),
  /** Matching: options by letter. */
  choices: z.record(z.string(), Text).nullish(),
  questions: z.array(BracketQuestionSchema).min(1),
});
type BracketExercise = z.infer<typeof BracketExerciseSchema>;

export const BracketWorkbookSchema = z.object({
  /** Picture files by name. */
  images: z.record(z.string(), Text).nullish(),
  parts: z.array(z.object({ id: Text, name: Text, exercises: z.array(BracketExerciseSchema) })).min(1),
});
export type BracketWorkbook = z.infer<typeof BracketWorkbookSchema>;

/** Kanji (or digits) followed by [reading]. */
const BRACKET = /([\u4e00-\u9fff々]+|[0-9０-９]+)\[([^\]]+)\]/gu;
export const bracketToRuby = (s: string) => s.replace(BRACKET, "<ruby>$1<rt>$2</rt></ruby>");
/** The text without its readings. */
export const withoutReadings = (s: string) => s.replace(BRACKET, "$1");
/** The text spelled in kana wherever a reading is given. */
export const inKana = (s: string) => s.replace(BRACKET, "$2");

/** "[tranh 1)] " panel tags: the picture sits above the exercise. */
const PANEL_TAG = /\[tranh [^\]]*\]\s*/gu;
const MARKER = /＿+|（[\s　]+）/gu;
const CHOICES_IN_PARENS = /（([^（）]*、[^（）]*)）/u;
const EMPTY_PARENS = "（　　）";
const BOX = "＿＿";

/** Accepted spellings: as written, in kana, and without the topic は. */
export function acceptedKeys(answers: readonly string[]): string[] {
  const all = answers.flatMap((k) => [withoutReadings(k), inKana(k)]);
  const noTopic = all.filter((k) => /は[ 　]/u.test(k)).map((k) => k.replace(/は[ 　]/u, ""));
  return [...new Set([...all, ...noTopic])];
}

function blank(b: BracketBlank): SourceBlank {
  if (b.free) return { k: "req", req: [], ...(b.rule ? { model: b.rule } : {}) };
  return { k: "sent", keys: acceptedKeys([b.answer ?? "", ...(b.accept ?? [])].filter(Boolean)) };
}

/** `a` is -1 when the answer is not among the options; the workbook check reports it. */
function item(e: BracketExercise, q: BracketQuestion): SourceItem {
  const note = q.note ? { n: q.note } : {};
  const answer = q.blanks[0].answer ?? "";
  const inlineChoices = e.type === "choice_inline" ? CHOICES_IN_PARENS.exec(q.prompt) : null;
  if (inlineChoices) {
    const options = inlineChoices[1].split("、").map((o) => o.trim());
    return {
      c: true,
      h: bracketToRuby(q.prompt.replace(inlineChoices[0], EMPTY_PARENS)),
      o: options.map(bracketToRuby),
      a: options.findIndex((o) => withoutReadings(o) === withoutReadings(answer)),
      ...note,
    };
  }
  if (e.type === "matching" && e.choices) {
    const options = Object.entries(e.choices);
    return {
      c: true,
      h: bracketToRuby(q.prompt),
      o: options.map(([letter, text]) => bracketToRuby(`${letter}. ${text}`)),
      a: options.findIndex(([letter]) => letter === answer),
      ...note,
    };
  }
  let prompt = q.prompt.replace(PANEL_TAG, "").trim();
  const inline = (prompt.match(MARKER)?.length ?? 0) === q.blanks.length;
  if (!inline) prompt = prompt.replace(/[：:]?\s*＿+\s*$/u, "").trim();
  if (!prompt) prompt = BOX;
  return { h: bracketToRuby(prompt), inline: inline || prompt === BOX, b: q.blanks.map(blank), ...note };
}

/**
 * `skipped` names the exercises left out because an answer is missing
 * (listening tasks without a key), since they cannot be graded.
 */
export function fromBracketWorkbook(
  lesson: number,
  src: BracketWorkbook,
): { source: WorkbookSource; skipped: string[] } {
  const parts: Record<string, string> = {};
  const exercises: SourceExercise[] = [];
  const skipped: string[] = [];
  for (const part of src.parts) {
    parts[part.id] = part.name;
    for (const e of part.exercises) {
      if (!e.questions.every((q) => q.blanks.every((b) => b.answer || b.free))) {
        skipped.push(e.title);
        continue;
      }
      exercises.push({
        id: `${lesson}-${e.id}`,
        part: part.id,
        t: e.title,
        ...(e.instruction_vi ? { i: e.instruction_vi } : {}),
        ...(e.examples?.length
          ? { ex: e.examples.map((x) => bracketToRuby(x.panel ? `${x.panel}：${x.text}` : x.text)) }
          : {}),
        ...(e.wordlist?.length ? { w: e.wordlist.map((h) => ({ h: bracketToRuby(h) })) } : {}),
        ...(e.images?.length ? { img: e.images.map((name) => src.images?.[name] ?? name) } : {}),
        items: e.questions.map((q) => item(e, q)),
      });
    }
  }
  return { source: { lesson, parts, exercises }, skipped };
}
