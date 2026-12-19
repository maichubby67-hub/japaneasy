import type { Exam } from "@/domain/exams";
import { EXAM_1 } from "./de-1";
import { EXAM_2 } from "./de-2";
import { EXAM_3 } from "./de-3";
import { EXAM_4 } from "./de-4";
import { EXAM_5 } from "./de-5";

/** All V1 exams, in display order. Add a new exam file here. */
export const EXAMS: readonly Exam[] = [EXAM_1, EXAM_2, EXAM_3, EXAM_4, EXAM_5];

export function findExam(id: string): Exam | undefined {
  return EXAMS.find((exam) => exam.id === id);
}
