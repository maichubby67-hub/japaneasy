import { z } from "zod";
import {
  EXAM_SCORE_DECIMALS,
  EXAM_SCORE_SCALE,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from "@/constants/app";
import { validateQuestion } from "./content";
import { correctAnswerText, gradeSubmission } from "./grading";
import type { Answer, Question } from "./types";

/**
 * V1 exam: a numbered set of questions with its answer key bundled in the
 * app. Grading runs in the browser (the owner accepted that answers are
 * visible to a determined student in V1).
 */
export interface Exam {
  /** URL-safe id, e.g. "de-1"; also the route /de-thi/de-1. */
  id: string;
  /** Display order, 1-based. */
  number: number;
  /** Display name, e.g. "Đề 1". */
  title: string;
  questions: Question[];
}

/** Username older versions asked for, before the class login. */
export const UsernameSchema = z
  .string()
  .trim()
  .min(USERNAME_MIN_LENGTH)
  .max(USERNAME_MAX_LENGTH);

/** Choice index, typed text, one string per blank (workbook parts), or blank. */
const AnswerSchema = z.union([
  z.number().int().nonnegative(),
  z.string(),
  z.array(z.string()),
  z.null(),
]);

/**
 * One submitted exam, kept in localStorage. Later sent as-is to the Google
 * Apps Script that emails the teacher and appends a row to the Sheet.
 */
export const ExamResultSchema = z.object({
  /** Whose result it is: the profile id (a typed username in older versions). */
  username: z.string().min(1),
  examId: z.string().min(1),
  answers: z.record(z.string(), AnswerSchema),
  /** Number of correct answers (open workbook questions are not counted). */
  score: z.number().int().nonnegative(),
  /** Number of questions. */
  maxScore: z.number().int().positive(),
  /** ISO 8601 timestamp of submission. */
  submittedAt: z.iso.datetime(),
});
export type ExamResult = z.infer<typeof ExamResultSchema>;

/** Grade a submission and package it as a stored result. */
export function buildExamResult(
  exam: Exam,
  username: string,
  answers: Record<string, Answer>,
  now: Date = new Date(),
): ExamResult {
  const graded = gradeSubmission(exam.questions, answers);
  return {
    username,
    examId: exam.id,
    answers,
    score: graded.score,
    maxScore: graded.maxScore,
    submittedAt: now.toISOString(),
  };
}

/** Correct answers converted to a scale (default 10), rounded to 1 decimal. */
export function scoreOnScale(
  score: number,
  maxScore: number,
  scale: number = EXAM_SCORE_SCALE,
): number {
  if (maxScore <= 0) return 0;
  const factor = 10 ** EXAM_SCORE_DECIMALS;
  return Math.round((score / maxScore) * scale * factor) / factor;
}

/** How the student's answer reads on the results screen; null if blank. */
export function answerText(question: Question, answer: Answer | undefined): string | null {
  if (answer === null || answer === undefined) return null;
  if (question.kind === "choice") {
    return typeof answer === "number" ? (question.choices[answer] ?? null) : null;
  }
  const text = String(answer).trim();
  return text === "" ? null : text;
}

export interface WrongAnswer {
  /** 1-based position in the exam. */
  number: number;
  question: Question;
  given: string | null;
  correct: string;
}

/** Every wrongly answered (or blank) question, in exam order. */
export function wrongAnswers(exam: Exam, stored: ExamResult["answers"]): WrongAnswer[] {
  // Exam answers are never per-blank arrays (those belong to workbook parts).
  const answers: Record<string, Answer> = Object.fromEntries(
    Object.entries(stored).map(([id, a]) => [id, Array.isArray(a) ? null : a]),
  );
  const graded = gradeSubmission(exam.questions, answers);
  return exam.questions.flatMap((question, i) =>
    graded.perQuestion[i].correct
      ? []
      : [
          {
            number: i + 1,
            question,
            given: answerText(question, answers[question.id]),
            correct: correctAnswerText(question),
          },
        ],
  );
}

/** Whether a question has an answer the student actually gave. */
export function isAnswered(answer: Answer | undefined): boolean {
  return answer !== undefined && answer !== null && answer !== "";
}

/** The most recent result of one user for one exam, if any. */
export function latestResult(
  results: readonly ExamResult[],
  username: string,
  examId: string,
): ExamResult | undefined {
  return results
    .filter((r) => r.username === username && r.examId === examId)
    .reduce<ExamResult | undefined>(
      (latest, r) => (!latest || r.submittedAt > latest.submittedAt ? r : latest),
      undefined,
    );
}

/** Parse stored results, dropping entries that no longer match the schema. */
export function parseStoredResults(raw: string | null): ExamResult[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const parsed = ExamResultSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Hand the results kept under one name to another; everyone else's stay as they are. */
export function reassignResults(results: readonly ExamResult[], from: string, to: string): ExamResult[] {
  return results.map((r) => (r.username === from ? { ...r, username: to } : r));
}

/** Parse the stored username; null if missing or invalid. */
export function parseStoredUsername(raw: string | null): string | null {
  const parsed = UsernameSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Check an exam file for authoring mistakes. Empty list = valid. */
export function validateExam(exam: Exam): string[] {
  const problems: string[] = [];
  if (exam.questions.length === 0) problems.push(`${exam.id} has no questions`);
  const seen = new Set<string>();
  for (const q of exam.questions) {
    if (!q.id.startsWith(`${exam.id}-`)) problems.push(`${q.id} must start with ${exam.id}-`);
    if (seen.has(q.id)) problems.push(`duplicate id ${q.id}`);
    seen.add(q.id);
    problems.push(...validateQuestion(q));
  }
  return problems;
}
