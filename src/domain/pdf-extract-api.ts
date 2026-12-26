// Contract between the browser and the `extract-pdf` Edge Function.
import { z } from "zod";
import { LessonSchema, SessionSchema, SkillSchema, type DraftQuestion } from "./schemas";

export const ExtractPdfRequestSchema = z.object({
  /** Object in the private pdf-imports bucket. */
  storagePath: z.string().min(1),
  defaults: z.object({ lesson: LessonSchema, session: SessionSchema, skill: SkillSchema }),
});
export type ExtractPdfRequest = z.infer<typeof ExtractPdfRequestSchema>;

export interface ExtractPdfResponse {
  drafts: DraftQuestion[];
}
