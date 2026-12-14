import type { LessonContent } from "@/domain/types";
import { LESSON_26 } from "./lesson-26";
import { LESSON_27 } from "./lesson-27";
import { LESSON_28 } from "./lesson-28";
import { LESSON_29 } from "./lesson-29";
import { LESSON_30 } from "./lesson-30";
import { LESSON_31 } from "./lesson-31";
import { LESSON_32 } from "./lesson-32";
import { LESSON_33 } from "./lesson-33";
import { LESSON_34 } from "./lesson-34";
import { LESSON_35 } from "./lesson-35";
import { LESSON_36 } from "./lesson-36";
import { LESSON_37 } from "./lesson-37";
import { LESSON_38 } from "./lesson-38";
import { LESSON_39 } from "./lesson-39";
import { LESSON_40 } from "./lesson-40";
import { LESSON_41 } from "./lesson-41";
import { LESSON_42 } from "./lesson-42";
import { LESSON_43 } from "./lesson-43";
import { LESSON_44 } from "./lesson-44";
import { LESSON_45 } from "./lesson-45";
import { LESSON_46 } from "./lesson-46";
import { LESSON_47 } from "./lesson-47";
import { LESSON_48 } from "./lesson-48";
import { LESSON_49 } from "./lesson-49";
import { LESSON_50 } from "./lesson-50";

const ALL: LessonContent[] = [
  LESSON_26, LESSON_27, LESSON_28, LESSON_29, LESSON_30,
  LESSON_31, LESSON_32, LESSON_33, LESSON_34, LESSON_35,
  LESSON_36, LESSON_37, LESSON_38, LESSON_39, LESSON_40,
  LESSON_41, LESSON_42, LESSON_43, LESSON_44, LESSON_45,
  LESSON_46, LESSON_47, LESSON_48, LESSON_49, LESSON_50,
];

/** Every authored lesson, keyed by lesson number. Add new lessons to ALL. */
export const LESSONS: Record<number, LessonContent> = Object.fromEntries(
  ALL.map((content) => [content.lesson, content]),
);
