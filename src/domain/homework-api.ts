// Contract between the browser and the `homework` Edge Function.
import { z } from "zod";
import type { GradeResult } from "./grading";
import type { HomeworkExercise } from "./homework-exercises";
import type { CoinReward } from "./rewards-api";
import { SubmitAttemptSchema } from "./schemas";
import type { PublicQuestion } from "./types";

export const HomeworkRequestSchema = z.discriminatedUnion("action", [
  /** Questions of an assignment, without the answers of what is not submitted yet. */
  z.object({ action: z.literal("load"), assignmentId: z.uuid() }),
  /** Grade one exercise (or the single questions) once, store it, then return the correct answers. */
  SubmitAttemptSchema.extend({ action: z.literal("submit") }),
]);
export type HomeworkRequest = z.input<typeof HomeworkRequestSchema>;

export interface LoadHomeworkResponse {
  /** Single questions, submitted together. */
  questions: PublicQuestion[];
  /** Workbook exercises, submitted one by one. */
  exercises: HomeworkExercise[];
}
interface Rewarded {
  /** Null when this work was paid before, or coins could not be written. */
  coins: CoinReward | null;
}
export interface SubmitHomeworkResponse extends Rewarded {
  result: GradeResult;
}
export interface SubmitExerciseResponse extends Rewarded {
  exercise: HomeworkExercise;
}
/** Sent with every non-2xx status. */
export interface FunctionErrorResponse {
  error: string;
}
