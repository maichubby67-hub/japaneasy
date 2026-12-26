import type { SubmitHomeworkResponse } from "@/domain/homework-api";
import type { GradeResult } from "@/domain/grading";
import { SaveDraftSchema, SubmitAttemptSchema, type SaveDraftInput, type SubmitAttemptInput } from "@/domain/schemas";
import { callHomework } from "@/lib/homework-client";
import { getSupabase } from "@/lib/supabase/client";

/** The Edge Function grades and stores the attempt, and only then reveals answers. */
export async function submitAttempt(
  input: SubmitAttemptInput,
): Promise<{ ok: true; result: GradeResult } | { ok: false }> {
  const parsed = SubmitAttemptSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const response = await callHomework<SubmitHomeworkResponse>({ action: "submit", ...parsed.data });
  return response.ok ? { ok: true, result: response.data.result } : { ok: false };
}

/**
 * Autosave unsubmitted answers so they survive sign-out and switching devices.
 * Runs as the student: RLS allows only their own draft for an assigned homework.
 */
export async function saveDraft(input: SaveDraftInput): Promise<{ ok: boolean }> {
  const parsed = SaveDraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const supabase = getSupabase();
  const { data: auth } = await supabase.auth.getSession();
  const studentId = auth.session?.user.id;
  if (!studentId) return { ok: false };
  const { assignmentId, answers } = parsed.data;

  // After submitting, the attempt is final: do not bring a draft back.
  const { data: attempt } = await supabase
    .from("attempts")
    .select("id")
    .eq("assignment_id", assignmentId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (attempt) return { ok: true };

  const { error } = await supabase
    .from("attempt_drafts")
    .upsert({ assignment_id: assignmentId, student_id: studentId, answers, updated_at: new Date().toISOString() });
  if (error) {
    console.error("saveDraft failed", { code: error.code, message: error.message });
    return { ok: false };
  }
  return { ok: true };
}
