// Parser for the typed PDF template (free path, no AI):
//
//   Bài 27
//   1. 日本語が＿＿＿。
//   A. はなせます
//   B. はなします
//   Đáp án: A
//   2. わたしは ピアノが ＿＿＿。
//   Đáp án: ひけます / 弾けます
//
// Lines starting with A-F are choices (multiple choice). A question without
// choices is a fill-in; its accepted answers are separated by "/".
import { MIN_TEXT_CHARS_PER_PAGE } from "@/constants/app";
import { DraftQuestionSchema, type DraftQuestion } from "./schemas";
import type { Skill } from "./types";

export interface DraftDefaults {
  lesson: number;
  session: 1 | 2;
  skill: Skill;
}

export interface TemplateParseResult {
  drafts: DraftQuestion[];
  /** Question numbers that could not be turned into a valid question. */
  skipped: number[];
}

const LESSON_LINE = /^Bài\s*(\d{1,2})\s*$/iu;
const SESSION_LINE = /^Buổi\s*([12])\s*$/iu;
const QUESTION_LINE = /^([0-9０-９]{1,3})\s*[.．)）]\s*(.*)$/u;
const CHOICE_LINE = /^([A-FＡ-Ｆ])\s*[.．)）]\s*(.+)$/u;
const ANSWER_LINE = /^Đáp\s*án\s*[:：]\s*(.+)$/iu;
const ANSWER_SEPARATOR = /\s*[/／]\s*/u;
const LETTER_A = "A".charCodeAt(0);

interface PendingQuestion {
  number: number;
  promptLines: string[];
  choices: string[];
  answer: string | null;
}

function letterIndex(raw: string): number {
  const letter = raw.normalize("NFKC").toUpperCase();
  return /^[A-F]$/.test(letter) ? letter.charCodeAt(0) - LETTER_A : -1;
}

function toDraft(q: PendingQuestion, defaults: DraftDefaults): DraftQuestion | null {
  if (q.answer === null) return null;
  const base = { ...defaults, prompt: q.promptLines.join("\n").trim() };
  if (q.choices.length > 0) {
    const byLetter = letterIndex(q.answer.trim());
    const correctIndex = byLetter >= 0 ? byLetter : q.choices.indexOf(q.answer.trim());
    const parsed = DraftQuestionSchema.safeParse({
      ...base,
      kind: "choice",
      choices: q.choices,
      correctIndex,
    });
    return parsed.success ? parsed.data : null;
  }
  const parsed = DraftQuestionSchema.safeParse({
    ...base,
    kind: "fill",
    acceptedAnswers: q.answer.split(ANSWER_SEPARATOR).filter(Boolean),
  });
  return parsed.success ? parsed.data : null;
}

export function parseTemplateText(text: string, defaults: DraftDefaults): TemplateParseResult {
  const drafts: DraftQuestion[] = [];
  const skipped: number[] = [];
  let current = { ...defaults };
  let pending: PendingQuestion | null = null;

  const flush = () => {
    if (!pending) return;
    const draft = toDraft(pending, current);
    if (draft) drafts.push(draft);
    else skipped.push(pending.number);
    pending = null;
  };

  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line) continue;
    let m: RegExpMatchArray | null;

    if ((m = line.match(LESSON_LINE))) {
      flush();
      current = { ...current, lesson: Number(m[1]) };
    } else if ((m = line.match(SESSION_LINE))) {
      flush();
      current = { ...current, session: Number(m[1]) as 1 | 2 };
    } else if ((m = line.match(ANSWER_LINE)) && pending) {
      pending.answer = m[1];
    } else if (
      (m = line.match(CHOICE_LINE)) &&
      pending &&
      pending.answer === null &&
      letterIndex(m[1]) === pending.choices.length
    ) {
      pending.choices.push(m[2].trim());
    } else if ((m = line.match(QUESTION_LINE))) {
      flush();
      pending = { number: Number(m[1].normalize("NFKC")), promptLines: [m[2]], choices: [], answer: null };
    } else if (pending && pending.choices.length === 0 && pending.answer === null) {
      pending.promptLines.push(line);
    }
  }
  flush();
  return { drafts, skipped };
}

/**
 * Hybrid rule: use the free text parser when the PDF has a real text layer
 * and the template produced questions; otherwise fall back to Claude AI.
 */
export function needsAiExtraction(text: string, pageCount: number, draftCount: number): boolean {
  const textChars = text.replace(/\s+/gu, "").length;
  const looksScanned = textChars < MIN_TEXT_CHARS_PER_PAGE * Math.max(pageCount, 1);
  return looksScanned || draftCount === 0;
}
