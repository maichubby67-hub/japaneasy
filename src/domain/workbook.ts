import { toHiragana, toKana } from "wanakana";
import { z } from "zod";
import type { ExamResult } from "./exams";

/**
 * V1 lesson homework ("workbook"): a lesson split into parts (練習B, 問題,
 * 復習, bổ trợ, kanji), each submitted and graded on its own in the browser.
 * Japanese text fields use the furigana notation in ./furigana.ts.
 */

const Id = z.string().min(1);
/** Japanese text in furigana notation. */
const JaText = z.string().min(1);

const ChoiceQuestionSchema = z.object({
  id: Id,
  kind: z.literal("choice"),
  prompt: JaText,
  choices: z.array(JaText).min(2),
  correctIndex: z.number().int().nonnegative(),
  /** Explanation, shown only after submitting. */
  note: z.string().optional(),
});

const TextQuestionSchema = z.object({
  id: Id,
  kind: z.literal("text"),
  prompt: JaText,
  /** Accepted answers for each blank, in order; the first is shown as the key. */
  blanks: z.array(z.array(z.string().min(1)).min(1)).min(1),
  /** Optional label per blank, e.g. ["ます形", "辞書形"]. */
  blankLabels: z.array(z.string()).optional(),
  /** Model reply to the sentence (練習B dialogues), shown after submitting. */
  reply: JaText.optional(),
  note: z.string().optional(),
});

const OpenQuestionSchema = z.object({
  id: Id,
  kind: z.literal("open"),
  prompt: JaText,
  /** Model answer for self-checking; open questions are not scored. */
  model: z.string().min(1),
  note: z.string().optional(),
});

export const WorkbookQuestionSchema = z.discriminatedUnion("kind", [
  ChoiceQuestionSchema,
  TextQuestionSchema,
  OpenQuestionSchema,
]);
export type WorkbookQuestion = z.infer<typeof WorkbookQuestionSchema>;

export const WorkbookGroupSchema = z.object({
  id: Id,
  /** Task instruction in Japanese (no Vietnamese hints before submitting). */
  instruction: JaText.optional(),
  questions: z.array(WorkbookQuestionSchema).min(1),
});
export type WorkbookGroup = z.infer<typeof WorkbookGroupSchema>;

export const WorkbookPartSchema = z.object({
  id: Id,
  title: z.string().min(1),
  source: z.string().optional(),
  groups: z.array(WorkbookGroupSchema).min(1),
});
export type WorkbookPart = z.infer<typeof WorkbookPartSchema>;

export const WorkbookSchema = z.object({
  /** URL id, e.g. "bai-26". */
  id: Id,
  lesson: z.number().int().positive(),
  title: z.string().min(1),
  parts: z.array(WorkbookPartSchema).min(1),
});
export type Workbook = z.infer<typeof WorkbookSchema>;

/** A student's answer: choice index, one string per blank, or open text. */
export type WorkbookAnswer = number | string | string[] | null;

const PUNCTUATION = /[\s。、．，,.!！?？「」『』（）()・…〜～:：;；"'”“’‘]/gu;
const LATIN = /[a-z]/i;

/**
 * Lenient normalization for typed answers: unify width (NFKC), drop spaces
 * and punctuation anywhere, romaji to kana, katakana to hiragana. Kanji stay
 * as they are, so an answer matches either the kanji key or the kana key.
 */
export function normalizeTyped(raw: string): string {
  let s = raw.normalize("NFKC").toLowerCase().replace(PUNCTUATION, "");
  if (LATIN.test(s)) s = toKana(s);
  return toHiragana(s, { convertLongVowelMark: false });
}

export function isBlankCorrect(accepted: readonly string[], given: string | undefined): boolean {
  if (!given || given.trim() === "") return false;
  const g = normalizeTyped(given);
  return accepted.some((a) => normalizeTyped(a) === g);
}

/** Whether a question counts toward the score (open questions do not). */
export function isScored(q: WorkbookQuestion): boolean {
  return q.kind !== "open";
}

export function isWorkbookCorrect(q: WorkbookQuestion, answer: WorkbookAnswer | undefined): boolean {
  switch (q.kind) {
    case "choice":
      return answer === q.correctIndex;
    case "text": {
      const given = Array.isArray(answer) ? answer : [];
      return q.blanks.every((accepted, i) => isBlankCorrect(accepted, given[i]));
    }
    case "open":
      return false;
  }
}

/** Every question has something filled in (open questions included). */
export function isWorkbookAnswered(q: WorkbookQuestion, answer: WorkbookAnswer | undefined): boolean {
  switch (q.kind) {
    case "choice":
      return typeof answer === "number";
    case "text":
      return (
        Array.isArray(answer) && q.blanks.every((_, i) => (answer[i] ?? "").trim() !== "")
      );
    case "open":
      return typeof answer === "string" && answer.trim() !== "";
  }
}

export function partQuestions(part: WorkbookPart): WorkbookQuestion[] {
  return part.groups.flatMap((g) => g.questions);
}

export interface WorkbookGrade {
  score: number;
  maxScore: number;
}

export function gradePart(
  part: WorkbookPart,
  answers: Record<string, WorkbookAnswer>,
): WorkbookGrade {
  const scored = partQuestions(part).filter(isScored);
  return {
    score: scored.filter((q) => isWorkbookCorrect(q, answers[q.id])).length,
    maxScore: scored.length,
  };
}

/** The key as shown on the results screen (first accepted answer per blank). */
export function workbookKeyText(q: WorkbookQuestion): string {
  switch (q.kind) {
    case "choice":
      return q.choices[q.correctIndex];
    case "text":
      return q.blanks.map((b) => b[0]).join(" / ");
    case "open":
      return q.model;
  }
}

/** The student's answer as shown on the results screen; null if blank. */
export function workbookAnswerText(
  q: WorkbookQuestion,
  answer: WorkbookAnswer | undefined,
): string | null {
  if (q.kind === "choice") return typeof answer === "number" ? (q.choices[answer] ?? null) : null;
  if (q.kind === "text") {
    const given = Array.isArray(answer) ? answer : [];
    const parts = q.blanks.map((_, i) => (given[i] ?? "").trim());
    return parts.every((p) => p === "") ? null : parts.map((p) => p || "—").join(" / ");
  }
  return typeof answer === "string" && answer.trim() !== "" ? answer.trim() : null;
}

export interface WorkbookReviewItem {
  /** 1-based position in the part. */
  number: number;
  question: WorkbookQuestion;
  given: string | null;
  key: string;
}

/** Wrong scored questions and all open questions, in part order. */
export function reviewPart(
  part: WorkbookPart,
  answers: Record<string, WorkbookAnswer>,
): { wrong: WorkbookReviewItem[]; open: WorkbookReviewItem[] } {
  const wrong: WorkbookReviewItem[] = [];
  const open: WorkbookReviewItem[] = [];
  partQuestions(part).forEach((question, i) => {
    const item = {
      number: i + 1,
      question,
      given: workbookAnswerText(question, answers[question.id]),
      key: workbookKeyText(question),
    };
    if (question.kind === "open") open.push(item);
    else if (!isWorkbookCorrect(question, answers[question.id])) wrong.push(item);
  });
  return { wrong, open };
}

/** Result id for one part, stored as ExamResult.examId: "bai-26/rb". */
export function partResultId(workbook: Workbook, part: WorkbookPart): string {
  return `${workbook.id}/${part.id}`;
}

/** Authoring checks beyond the schema. Empty list = valid. */
export function validateWorkbook(wb: Workbook): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const partIds = new Set<string>();
  for (const part of wb.parts) {
    if (partIds.has(part.id)) problems.push(`duplicate part ${part.id}`);
    partIds.add(part.id);
    for (const q of partQuestions(part)) {
      if (seen.has(q.id)) problems.push(`duplicate id ${q.id}`);
      seen.add(q.id);
      if (q.kind === "choice" && q.correctIndex >= q.choices.length) {
        problems.push(`${q.id} correctIndex out of range`);
      }
      if (q.kind === "text" && q.blankLabels && q.blankLabels.length !== q.blanks.length) {
        problems.push(`${q.id} blankLabels length differs from blanks`);
      }
    }
  }
  return problems;
}

/** Package a graded part as a stored result (same record as exams). */
export function buildPartResult(
  workbook: Workbook,
  part: WorkbookPart,
  username: string,
  answers: Record<string, WorkbookAnswer>,
  now: Date = new Date(),
): ExamResult {
  const { score, maxScore } = gradePart(part, answers);
  return {
    username,
    examId: partResultId(workbook, part),
    answers,
    score,
    maxScore,
    submittedAt: now.toISOString(),
  };
}

const DraftSchema = z.record(
  z.string(),
  z.union([z.number().int().nonnegative(), z.string(), z.array(z.string()), z.null()]),
);

/** Parse a stored draft; empty if missing or corrupt. */
export function parseDraft(raw: string | null): Record<string, WorkbookAnswer> {
  if (!raw) return {};
  try {
    const parsed = DraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}
