// Results of one teaching session: the homework linked to it, counted up to
// the last deadline of the session, so they never change afterwards.
import { z } from "zod";
import { FREEZE_DELAY_MS, HARD_QUESTIONS_SHOWN, REVIEW_BELOW_PERCENT } from "@/constants/app";
import { answerText } from "./exams";
import { correctAnswerText } from "./grading";
import { sharePercent, type WorkProgress } from "./progress";
import type { SnapshotQuestionSchema } from "./schemas";
import type { WorkbookQuestion } from "./homework-exercises";
import { blankKeyLabel, isBlankCorrect, itemBlanks, type WorkbookAnswer, type WorkbookItem } from "./workbook";

export type AssignedQuestion = z.infer<typeof SnapshotQuestionSchema> | WorkbookQuestion;

const Count = z.number().int().nonnegative();

/** Stored in session_reports.results; one homework is complete in itself. */
export const HomeworkReportSchema = z.object({
  id: z.string(),
  title: z.string(),
  dueAt: z.string(),
  /** Answer boxes given to each student. */
  total: Count,
  students: z.array(z.object({ id: z.string(), name: z.string(), answered: Count, correct: Count })),
  questions: z.array(
    z.object({
      id: z.string(),
      /** Japanese text in furigana notation. */
      label: z.string(),
      /** Grammar point, or the exercise title while the bank has none. */
      topic: z.string().nullable(),
      answered: Count,
      correct: Count,
      /** Students with at least one wrong box. */
      wrongStudents: Count,
    }),
  ),
});
export type HomeworkReport = z.infer<typeof HomeworkReportSchema>;
export const SessionReportSchema = z.object({ homework: z.array(HomeworkReportSchema) });

export interface ReportAnswer {
  studentId: string;
  questionId: string;
  score: number;
  maxScore: number;
  submittedAt: string;
}

const time = (moment: string) => new Date(moment).getTime();

/** Results stop counting at the last deadline of the session; null without homework. */
export function sessionCutoff(homework: readonly { dueAt: string }[]): number | null {
  return homework.length === 0 ? null : Math.max(...homework.map((h) => time(h.dueAt)));
}

/** Store the results only some time after the cutoff, so a clock that runs fast cannot store them early. */
export function canFreeze(cutoff: number | null, now: number): boolean {
  return cutoff !== null && now >= cutoff + FREEZE_DELAY_MS;
}

/** Enrolled at that moment: joining or leaving later does not change old results. */
export function isEnrolledAt(enrollment: { joined_at: string; left_at: string | null }, moment: number): boolean {
  return time(enrollment.joined_at) <= moment && (enrollment.left_at === null || time(enrollment.left_at) > moment);
}

export function questionLabel(question: AssignedQuestion): string {
  if (question.kind !== "workbook") return question.prompt;
  const { item } = question;
  if (item.kind !== "table") return item.prompt;
  return item.cells.flatMap((c) => ("given" in c ? [c.given] : [])).join(" / ");
}

const questionPoints = (question: AssignedQuestion) => (question.kind === "workbook" ? question.points : 1);

export function buildHomeworkReport(input: {
  id: string;
  title: string;
  dueAt: string;
  cutoff: number;
  questions: readonly AssignedQuestion[];
  topicOf: (question: AssignedQuestion) => string | null;
  students: readonly { id: string; name: string }[];
  answers: readonly ReportAnswer[];
}): HomeworkReport {
  const inTime = input.answers.filter((a) => time(a.submittedAt) <= input.cutoff);
  const total = (rows: readonly ReportAnswer[]) => ({
    answered: rows.reduce((sum, a) => sum + a.maxScore, 0),
    correct: rows.reduce((sum, a) => sum + a.score, 0),
  });
  const ofStudent = Map.groupBy(inTime, (a) => a.studentId);
  const ofQuestion = Map.groupBy(inTime, (a) => a.questionId);
  return {
    id: input.id,
    title: input.title,
    dueAt: input.dueAt,
    total: input.questions.reduce((sum, q) => sum + questionPoints(q), 0),
    students: input.students.map(({ id, name }) => ({ id, name, ...total(ofStudent.get(id) ?? []) })),
    questions: input.questions.map((q) => {
      const own = ofQuestion.get(q.id) ?? [];
      return {
        id: q.id,
        label: questionLabel(q),
        topic: input.topicOf(q),
        ...total(own),
        wrongStudents: own.filter((a) => a.score < a.maxScore).length,
      };
    }),
  };
}

/**
 * Stored results are used as they are, also when the homework was deleted since.
 * Homework added later, or given a new deadline, still has to be counted.
 */
export function splitStored<A extends { id: string; dueAt: string }>(
  assigned: readonly A[],
  stored: readonly HomeworkReport[],
): { toCount: A[]; kept: HomeworkReport[] } {
  const toCount = assigned.filter((a) => !stored.some((h) => h.id === a.id && time(h.dueAt) === time(a.dueAt)));
  const counted = new Set(toCount.map((a) => a.id));
  return { toCount, kept: stored.filter((h) => !counted.has(h.id)) };
}

export interface StudentSessionWork {
  id: string;
  name: string;
  work: WorkProgress;
}

/** What each student did over all homework of the session. `overrideOf` is the teacher's manual grade, which always wins. */
export function studentWorks(
  homework: readonly HomeworkReport[],
  overrideOf: (homeworkId: string, studentId: string) => number | null,
): StudentSessionWork[] {
  const rows = homework.flatMap((h) =>
    h.students.map((s) => ({
      ...s,
      total: h.total,
      correct: Math.min(overrideOf(h.id, s.id) ?? s.correct, s.answered),
    })),
  );
  return [...Map.groupBy(rows, (r) => r.id)].map(([id, own]) => {
    const sum = (pick: (row: (typeof own)[number]) => number) => own.reduce((all, row) => all + pick(row), 0);
    const total = sum((r) => r.total);
    const answered = sum((r) => r.answered);
    const status = answered === 0 ? "not_started" : answered >= total ? "submitted" : "working";
    return {
      id,
      name: own[0].name,
      work: { status, total, answered, correct: answered === 0 ? null : sum((r) => r.correct) },
    };
  });
}

/** The questions most students got wrong, worst first. */
export function hardQuestions(homework: readonly HomeworkReport[]) {
  return homework
    .flatMap((h) => h.questions.map((q) => ({ ...q, homeworkId: h.id })))
    .filter((q) => q.wrongStudents > 0)
    .sort((a, b) => b.wrongStudents - a.wrongStudents)
    .slice(0, HARD_QUESTIONS_SHOWN);
}

/** Topics the class should review: accuracy below the threshold, weakest first. */
export function topicsToReview(homework: readonly HomeworkReport[]): { topic: string; accuracy: number }[] {
  const byTopic = Map.groupBy(
    homework.flatMap((h) => h.questions).filter((q) => q.topic !== null),
    (q) => q.topic ?? "",
  );
  return [...byTopic]
    .flatMap(([topic, own]) => {
      const accuracy = sharePercent(
        own.reduce((sum, q) => sum + q.correct, 0),
        own.reduce((sum, q) => sum + q.answered, 0),
      );
      return accuracy !== null && accuracy < REVIEW_BELOW_PERCENT ? [{ topic, accuracy }] : [];
    })
    .sort((a, b) => a.accuracy - b.accuracy);
}

function itemTexts(item: WorkbookItem, answer: WorkbookAnswer): { given: string[]; key: string[] } {
  if (item.kind === "choice") {
    return {
      given: typeof answer === "number" && item.choices[answer] ? [item.choices[answer]] : [],
      key: [item.choices[item.correctIndex]],
    };
  }
  return { given: Array.isArray(answer) ? answer : [], key: itemBlanks(item).map(blankKeyLabel) };
}

/** Which answer boxes are right, in the same order as `answerTexts`; null when the question is graded as a whole. */
export function boxResults(question: AssignedQuestion, answer: WorkbookAnswer): boolean[] | null {
  if (question.kind !== "workbook" || question.item.kind === "choice") return null;
  const given = Array.isArray(answer) ? answer : [];
  return itemBlanks(question.item).map((blank, i) => isBlankCorrect(blank, given[i]));
}

/** A submitted answer and its key as text, one entry per answer box. */
export function answerTexts(question: AssignedQuestion, answer: WorkbookAnswer): { given: string[]; key: string[] } {
  if (question.kind === "workbook") return itemTexts(question.item, answer);
  const given = Array.isArray(answer) ? null : answerText(question, answer);
  return { given: given === null ? [] : [given], key: [correctAnswerText(question)] };
}
