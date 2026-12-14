import { toKana } from "wanakana";
import type { Answer, Question } from "./types";

const TRAILING_PUNCTUATION = /[。．.!！?？\s]+$/u;
const LATIN = /[a-z]/i;

/** Trim, unify full/half width (NFKC), convert romaji to kana. */
export function normalizeAnswer(raw: string): string {
  let s = raw.normalize("NFKC").trim().toLowerCase();
  s = s.replace(TRAILING_PUNCTUATION, "").replace(/\s+/gu, "");
  if (LATIN.test(s)) s = toKana(s);
  return s;
}

export function isCorrect(question: Question, answer: Answer): boolean {
  if (answer === null) return false;
  if (question.kind === "choice") return answer === question.correctIndex;
  const given = normalizeAnswer(String(answer));
  return question.acceptedAnswers.some((a) => normalizeAnswer(a) === given);
}

export function correctAnswerText(question: Question): string {
  return question.kind === "choice"
    ? question.choices[question.correctIndex]
    : question.acceptedAnswers[0];
}

export interface GradeResult {
  score: number;
  maxScore: number;
  perQuestion: { id: string; correct: boolean; correctAnswer: string }[];
}

/** Grade a submission. In production this runs only on the server. */
export function gradeSubmission(
  questions: Question[],
  answers: Record<string, Answer>,
): GradeResult {
  const perQuestion = questions.map((q) => ({
    id: q.id,
    correct: isCorrect(q, answers[q.id] ?? null),
    correctAnswer: correctAnswerText(q),
  }));
  return {
    score: perQuestion.filter((p) => p.correct).length,
    maxScore: questions.length,
    perQuestion,
  };
}
