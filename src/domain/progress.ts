import {
  N4_FIRST_LESSON,
  N4_LAST_LESSON,
  N5_FIRST_LESSON,
  N5_LESSON_COUNT,
  PERCENT,
  SESSIONS_PER_LESSON,
} from "@/constants/app";
import { isAnswered } from "./exams";
import type { Attempt, ClassSession, Homework, IsoDate } from "./types";
import type { WorkbookAnswer } from "./workbook";

export type Level = "N5" | "N4";

const LEVEL_RANGE: Record<Level, [number, number]> = {
  N5: [N5_FIRST_LESSON, N5_LESSON_COUNT],
  N4: [N4_FIRST_LESSON, N4_LAST_LESSON],
};

/** Local calendar date as YYYY-MM-DD (never toISOString, which is UTC). */
export function toIsoDate(d: Date): IsoDate {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

type TaughtSession = Pick<ClassSession, "lesson" | "date">;

/**
 * Course progress is schedule-based: a lesson counts once every one of its
 * scheduled sessions has taken place (date <= today). Homework is ignored.
 */
export function lessonsTaught(
  schedule: TaughtSession[],
  today: IsoDate,
  level: Level,
): number[] {
  const [first, last] = LEVEL_RANGE[level];
  const done: number[] = [];
  for (let lesson = first; lesson <= last; lesson++) {
    const held = schedule.filter(
      (s) => s.lesson === lesson && s.date <= today,
    );
    if (held.length >= SESSIONS_PER_LESSON) done.push(lesson);
  }
  return done;
}

export interface CourseProgress {
  /** Lessons taught so far. */
  done: number;
  total: number;
  percent: number;
}

export function courseProgress(schedule: TaughtSession[], today: IsoDate, level: Level): CourseProgress {
  const [first, last] = LEVEL_RANGE[level];
  const total = last - first + 1;
  const done = lessonsTaught(schedule, today, level).length;
  return { done, total, percent: Math.round((done / total) * PERCENT) };
}

export function courseProgressPercent(schedule: TaughtSession[], today: IsoDate, level: Level): number {
  return courseProgress(schedule, today, level).percent;
}

/** A lesson is completed when every assigned homework is submitted. */
export function isLessonCompleted(
  lesson: number,
  homeworks: Homework[],
  submittedIds: ReadonlySet<string>,
): boolean {
  const assigned = homeworks.filter((h) => h.lesson === lesson);
  return assigned.length > 0 && assigned.every((h) => submittedIds.has(h.id));
}

/** Accuracy across all attempts, in percent; null when nothing submitted. */
export function accuracyPercent(attempts: Attempt[]): number | null {
  const max = attempts.reduce((sum, a) => sum + a.maxScore, 0);
  if (max === 0) return null;
  const score = attempts.reduce((sum, a) => sum + a.score, 0);
  return Math.round((score / max) * PERCENT);
}

/** Nearest homework whose due date is today or later and not yet submitted. */
export function nextDeadline(
  homeworks: Homework[],
  today: IsoDate,
  submittedIds: ReadonlySet<string>,
): Homework | null {
  const upcoming = homeworks
    .filter((h) => h.dueDate >= today && !submittedIds.has(h.id))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return upcoming[0] ?? null;
}

/** Share of `total` in whole percent; null when there is nothing to divide by. */
export function sharePercent(part: number, total: number): number | null {
  return total === 0 ? null : Math.round((part / total) * PERCENT);
}

/** Average score out of 100 of the students who finished; null when nobody did. */
export function averageScore(works: readonly WorkProgress[]): number | null {
  const finished = works.filter((w) => w.status === "submitted" && w.total > 0);
  if (finished.length === 0) return null;
  const scores = finished.map((w) => ((w.correct ?? 0) / w.total) * PERCENT);
  return Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
}

export type WorkStatus = "submitted" | "working" | "not_started";

/** One student's work on one homework. */
export interface WorkProgress {
  status: WorkStatus;
  /** Answer boxes assigned (a single question is one box). */
  total: number;
  /** Boxes answered so far. */
  answered: number;
  /** Null until something is submitted: drafts are not graded. */
  correct: number | null;
}

/** Boxes with something in them: one per question, or one per text of a workbook question. */
function countAnswered(answers: Record<string, WorkbookAnswer>): number {
  return Object.values(answers)
    .flat()
    .filter(isAnswered).length;
}

export function workProgress(input: {
  total: number;
  /** What was submitted so far; a homework is submitted exercise by exercise. */
  attempt: { answered: number; correct: number; completed: boolean } | null;
  /** Autosaved answers, counted only while nothing is submitted. */
  draft: Record<string, WorkbookAnswer> | null;
}): WorkProgress {
  const { total, attempt } = input;
  if (attempt) {
    const { answered, correct, completed } = attempt;
    return { status: completed ? "submitted" : "working", total, answered, correct };
  }
  const answered = countAnswered(input.draft ?? {});
  return { status: answered > 0 ? "working" : "not_started", total, answered, correct: null };
}

/** Completion = answered / assigned. */
export function completionPercent(work: Pick<WorkProgress, "answered" | "total">): number {
  return sharePercent(work.answered, work.total) ?? 0;
}

/** Accuracy = correct / answered. Unanswered questions never count as wrong; null means N/A. */
export function workAccuracyPercent(work: Pick<WorkProgress, "answered" | "correct">): number | null {
  return work.correct === null ? null : sharePercent(work.correct, work.answered);
}

/** Totals of one homework over all its students. */
export function summarizeWork(works: readonly WorkProgress[]) {
  const graded = works.filter((w) => w.correct !== null);
  const sum = (rows: readonly WorkProgress[], pick: (w: WorkProgress) => number) =>
    rows.reduce((total, w) => total + pick(w), 0);
  const submitted = works.filter((w) => w.status === "submitted").length;
  return {
    assigned: works.length,
    submitted,
    missing: works.length - submitted,
    submittedPercent: sharePercent(submitted, works.length) ?? 0,
    completionPercent: sharePercent(sum(works, (w) => w.answered), sum(works, (w) => w.total)) ?? 0,
    accuracyPercent: sharePercent(sum(graded, (w) => w.correct ?? 0), sum(graded, (w) => w.answered)),
  };
}
