import type { LessonContent } from "@/domain/types";
import { LESSON_26 } from "./lesson-26";
import { LESSON_27 } from "./lesson-27";
import { LESSON_28 } from "./lesson-28";
import { LESSON_29 } from "./lesson-29";
import { LESSON_30 } from "./lesson-30";

const ALL: LessonContent[] = [LESSON_26, LESSON_27, LESSON_28, LESSON_29, LESSON_30];

/** Every authored lesson, keyed by lesson number. Add new lessons to ALL. */
export const LESSONS: Record<number, LessonContent> = Object.fromEntries(
  ALL.map((content) => [content.lesson, content]),
);
