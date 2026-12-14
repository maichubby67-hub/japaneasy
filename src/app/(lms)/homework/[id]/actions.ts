"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import { gradeSubmission, type GradeResult } from "@/domain/grading";
import { SubmitAttemptSchema, type SubmitAttemptInput } from "@/domain/schemas";
import { requireStudent } from "@/lib/auth";
import { loadSnapshotQuestions } from "@/lib/homework";
import { createAdminClient } from "@/lib/supabase/admin";

/** Grade on the server, store the attempt, and only then reveal answers. */
export async function submitAttempt(
  input: SubmitAttemptInput,
): Promise<{ ok: true; result: GradeResult } | { ok: false }> {
  const { supabase, profile } = await requireStudent();
  const parsed = SubmitAttemptSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { assignmentId, answers } = parsed.data;

  // RLS: this returns a row only if the assignment is published and assigned to the student.
  const { data: visible } = await supabase.from("assignments").select("id").eq("id", assignmentId).maybeSingle();
  if (!visible) return { ok: false };

  const loaded = await loadSnapshotQuestions(assignmentId);
  if (!loaded.ok) return { ok: false };
  const questions = loaded.questions;
  const result = gradeSubmission(questions, answers);
  const { error } = await createAdminClient()
    .from("attempts")
    .insert({
      assignment_id: assignmentId,
      student_id: profile.id,
      answers,
      results: result.perQuestion,
      score: result.score,
      max_score: result.maxScore,
    });
  // Unique (assignment_id, student_id): a second submission is rejected here.
  if (error) return { ok: false };
  revalidatePath(ROUTES.homework);
  return { ok: true, result };
}
