import type { LessonContent } from "@/domain/types";
import { LESSON_26 } from "./lesson-26";

/** Every authored lesson, keyed by lesson number. Add new lessons here. */
export const LESSONS: Record<number, LessonContent> = {
  [LESSON_26.lesson]: LESSON_26,
};
