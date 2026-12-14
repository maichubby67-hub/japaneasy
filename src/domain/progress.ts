import {
  N4_FIRST_LESSON,
  N4_LAST_LESSON,
  N5_FIRST_LESSON,
  N5_LESSON_COUNT,
  PERCENT,
  SESSIONS_PER_LESSON,
} from "@/constants/app";
import type { Attempt, ClassSession, Homework, IsoDate } from "./types";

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

/**
 * Course progress is schedule-based: a lesson counts once every one of its
 * scheduled sessions has taken place (date <= today). Homework is ignored.
 */
export function lessonsTaught(
  schedule: ClassSession[],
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

export function courseProgressPercent(
  schedule: ClassSession[],
  today: IsoDate,
  level: Level,
): number {
  const [first, last] = LEVEL_RANGE[level];
  const total = last - first + 1;
  const taught = lessonsTaught(schedule, today, level).length;
  return Math.round((taught / total) * PERCENT);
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
