import { gradeSubmission, type GradeResult } from "@/domain/grading";
import { SubmitAttemptSchema, type SubmitAttemptInput } from "@/domain/schemas";
import { loadSnapshotQuestions } from "@/lib/homework";
import { getSupabase } from "@/lib/supabase/client";

/**
 * Teacher preview: grade exactly like a student submission, but save nothing.
 * Runs in the teacher's browser, because RLS lets only teachers read answers.
 */
export async function gradePreview(
  input: SubmitAttemptInput,
): Promise<{ ok: true; result: GradeResult } | { ok: false }> {
  const parsed = SubmitAttemptSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const loaded = await loadSnapshotQuestions(getSupabase(), parsed.data.assignmentId);
  if (!loaded.ok) return { ok: false };
  return { ok: true, result: gradeSubmission(loaded.questions, parsed.data.answers) };
}
