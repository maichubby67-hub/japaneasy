"use server";

import { gradeSubmission, type GradeResult } from "@/domain/grading";
import { SubmitAttemptSchema, type SubmitAttemptInput } from "@/domain/schemas";
import { requireAdmin } from "@/lib/auth";
import { loadSnapshotQuestions } from "@/lib/homework";

/** Teacher preview: grade exactly like a student submission, but save nothing. */
export async function gradePreview(
  input: SubmitAttemptInput,
): Promise<{ ok: true; result: GradeResult } | { ok: false }> {
  await requireAdmin();
  const parsed = SubmitAttemptSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const questions = await loadSnapshotQuestions(parsed.data.assignmentId);
  return { ok: true, result: gradeSubmission(questions, parsed.data.answers) };
}
