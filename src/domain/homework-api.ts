// Contract between the browser and the `homework` Edge Function.
import { z } from "zod";
import type { GradeResult } from "./grading";
import { AnswersSchema } from "./schemas";
import type { PublicQuestion } from "./types";

export const HomeworkRequestSchema = z.discriminatedUnion("action", [
  /** Questions of an assignment, without their answers. */
  z.object({ action: z.literal("load"), assignmentId: z.uuid() }),
  /** Grade once, store the attempt, then return the correct answers. */
  z.object({ action: z.literal("submit"), assignmentId: z.uuid(), answers: AnswersSchema }),
]);
export type HomeworkRequest = z.infer<typeof HomeworkRequestSchema>;

export interface LoadHomeworkResponse {
  questions: PublicQuestion[];
}
export interface SubmitHomeworkResponse {
  result: GradeResult;
}
/** Sent with every non-2xx status. */
export interface FunctionErrorResponse {
  error: string;
}
