// The order of a whole course and how it is laid out over the class days.
import {
  COURSE_EXAMS_AFTER,
  LESSONS_PER_REVIEW,
  N4_FIRST_LESSON,
  N4_LAST_LESSON,
  N5_FIRST_LESSON,
  N5_LESSON_COUNT,
  SESSION_NUMBERS,
} from "@/constants/app";
import { addDays, weekOf } from "./calendar";
import type { ClassLevel } from "./calendar-sync";
import type { IsoDate } from "./types";

export type ReviewKind = "review" | "exam";

export type CourseStep =
  | { kind: "session"; lesson: number; sessionNo: number }
  | { kind: ReviewKind; firstLesson: number; lastLesson: number };

const LESSON_RANGE: Record<ClassLevel, { first: number; last: number }> = {
  N5: { first: N5_FIRST_LESSON, last: N5_LESSON_COUNT },
  N4: { first: N4_FIRST_LESSON, last: N4_LAST_LESSON },
};

/** Two sessions a lesson, a review after every fifth lesson, then an exam where the plan has one. */
export function courseSteps(level: ClassLevel): CourseStep[] {
  const { first, last } = LESSON_RANGE[level];
  const steps: CourseStep[] = [];
  for (let lesson = first; lesson <= last; lesson++) {
    steps.push(...SESSION_NUMBERS.map((sessionNo) => ({ kind: "session" as const, lesson, sessionNo })));
    if (lesson % LESSONS_PER_REVIEW === 0) {
      steps.push({ kind: "review", firstLesson: lesson - LESSONS_PER_REVIEW + 1, lastLesson: lesson });
    }
    if (COURSE_EXAMS_AFTER.has(lesson)) steps.push({ kind: "exam", firstLesson: first, lastLesson: lesson });
  }
  return steps;
}

/** The same for a step of the course and for the row that stores it. */
export const stepKey = (step: CourseStep) =>
  step.kind === "session" ? `session/${step.lesson}/${step.sessionNo}` : `${step.kind}/${step.lastLesson}`;

export interface StoredStep {
  step: CourseStep;
  day: IsoDate;
  /** False once taught or cancelled: it keeps its day. */
  planned: boolean;
}

/** Where to go on: right after the last step of the course that is on the calendar. */
export function nextStepIndex(steps: readonly CourseStep[], stored: readonly StoredStep[]): number {
  const keys = new Set(stored.map((s) => stepKey(s.step)));
  return steps.findLastIndex((s) => keys.has(stepKey(s))) + 1;
}

export interface PlannedStep {
  step: CourseStep;
  day: IsoDate;
  change: "add" | "move" | "keep";
}

interface ScheduleRequest {
  /** The steps to lay out, in order. */
  steps: readonly CourseStep[];
  /** Days of the week the class meets, 0 = Monday. */
  weekdays: ReadonlySet<number>;
  /** The first day that may be used. */
  from: IsoDate;
  today: IsoDate;
  stored: readonly StoredStep[];
}

/**
 * One step per class day. A step already on the calendar moves to its new day
 * unless it is over; a day held by another step of the class stays free.
 */
export function planSchedule({ steps, weekdays, from, today, stored }: ScheduleRequest): PlannedStep[] {
  if (weekdays.size === 0) return [];
  const storedByKey = new Map(stored.map((s) => [stepKey(s.step), s]));
  const isFixed = (s: StoredStep) => !s.planned || s.day < today;
  const open = steps.filter((step) => {
    const current = storedByKey.get(stepKey(step));
    return !current || !isFixed(current);
  });
  const openKeys = new Set(open.map(stepKey));
  const taken = new Set(stored.filter((s) => !openKeys.has(stepKey(s.step))).map((s) => s.day));

  let day = from;
  return open.map((step) => {
    while (!weekdays.has(weekOf(day).indexOf(day)) || taken.has(day)) day = addDays(day, 1);
    const current = storedByKey.get(stepKey(step));
    const planned: PlannedStep = { step, day, change: !current ? "add" : current.day === day ? "keep" : "move" };
    day = addDays(day, 1);
    return planned;
  });
}
