import type { HomeworkActions } from "@/app/(lms)/homework/item/HomeworkWork";
import { gradeSubmission } from "@/domain/grading";
import type { Answer } from "@/domain/types";
import { loadExercises, type Snapshot } from "@/lib/homework";
import { getSupabase } from "@/lib/supabase/client";

/**
 * Teacher preview: grade exactly like a student submission, but save nothing.
 * Runs in the teacher's browser, because RLS lets only teachers read answers.
 */
export function previewActions({ singles, workbook }: Snapshot): HomeworkActions {
  return {
    async submitExercise(exerciseId, answers) {
      const own = workbook.filter((q) => q.exerciseId === exerciseId);
      const [exercise] = await loadExercises(getSupabase(), own, answers);
      return { ok: true, exercise };
    },
    submitSingles: async (answers) => ({
      ok: true,
      result: gradeSubmission(singles, answers as Record<string, Answer>),
    }),
  };
}
