import { N4_LAST_LESSON, N5_FIRST_LESSON, SESSION_NUMBERS, SKILLS } from "@/constants/app";

export const LESSON_OPTIONS = Array.from(
  { length: N4_LAST_LESSON - N5_FIRST_LESSON + 1 },
  (_, i) => N5_FIRST_LESSON + i,
);
export { SESSION_NUMBERS, SKILLS };

export const inputClass = "choice w-full font-normal";
