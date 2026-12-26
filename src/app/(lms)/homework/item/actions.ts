import type { SubmitExerciseResponse, SubmitHomeworkResponse } from "@/domain/homework-api";
import { SaveDraftSchema, type SaveDraftInput } from "@/domain/schemas";
import { callHomework } from "@/lib/homework-client";
import { getSupabase } from "@/lib/supabase/client";
import type { HomeworkActions } from "./HomeworkWork";

/** The Edge Function grades and stores each submission, and only then reveals its answers. */
export function studentActions(assignmentId: string): HomeworkActions {
  return {
    async submitExercise(exerciseId, answers) {
      const response = await callHomework<SubmitExerciseResponse>({ action: "submit", assignmentId, exerciseId, answers });
      return response.ok ? { ok: true, exercise: response.data.exercise } : { ok: false };
    },
    async submitSingles(answers) {
      const response = await callHomework<SubmitHomeworkResponse>({ action: "submit", assignmentId, answers });
      return response.ok ? { ok: true, result: response.data.result } : { ok: false };
    },
    saveDraft,
  };
}

/**
 * Autosave unsubmitted answers so they survive sign-out and switching devices.
 * Runs as the student: RLS allows only their own draft for an assigned homework.
 */
async function saveDraft(input: SaveDraftInput): Promise<{ ok: boolean }> {
  const parsed = SaveDraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const supabase = getSupabase();
  const { data: auth } = await supabase.auth.getSession();
  const studentId = auth.session?.user.id;
  if (!studentId) return { ok: false };
  const { assignmentId, answers } = parsed.data;

  // Once everything is submitted the attempt is final: do not bring a draft back.
  const { data: attempt } = await supabase
    .from("attempts")
    .select("id")
    .eq("assignment_id", assignmentId)
    .eq("student_id", studentId)
    .not("completed_at", "is", null)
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
