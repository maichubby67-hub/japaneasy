"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import { gradeSubmission, type GradeResult } from "@/domain/grading";
import { SaveDraftSchema, SubmitAttemptSchema, type SaveDraftInput, type SubmitAttemptInput } from "@/domain/schemas";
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
  // The draft is no longer needed once the attempt is stored.
  const { error: draftError } = await supabase
    .from("attempt_drafts")
    .delete()
    .eq("assignment_id", assignmentId)
    .eq("student_id", profile.id);
  if (draftError) console.error("draft cleanup failed", { code: draftError.code, message: draftError.message });
  revalidatePath(ROUTES.homework);
  return { ok: true, result };
}

/**
 * Autosave unsubmitted answers so they survive sign-out and switching devices.
 * Runs as the student: RLS allows only their own draft for an assigned homework.
 */
export async function saveDraft(input: SaveDraftInput): Promise<{ ok: boolean }> {
  const { supabase, profile } = await requireStudent();
  const parsed = SaveDraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { assignmentId, answers } = parsed.data;

  // After submitting, the attempt is final: do not bring a draft back.
  const { data: attempt } = await supabase
    .from("attempts")
    .select("id")
    .eq("assignment_id", assignmentId)
    .eq("student_id", profile.id)
    .maybeSingle();
  if (attempt) return { ok: true };

  const { error } = await supabase
    .from("attempt_drafts")
    .upsert({ assignment_id: assignmentId, student_id: profile.id, answers, updated_at: new Date().toISOString() });
  if (error) {
    console.error("saveDraft failed", { code: error.code, message: error.message });
    return { ok: false };
  }
  return { ok: true };
}
