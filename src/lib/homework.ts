import "server-only";
import { SnapshotQuestionSchema } from "@/domain/schemas";
import type { Question } from "@/domain/types";
import { createAdminClient } from "./supabase/admin";

export type SnapshotLoad = { ok: true; questions: Question[] } | { ok: false; reason: string };

/**
 * Frozen questions of an assignment, answers included. Reads with the service
 * role because students have no RLS access to assignment_questions; callers
 * must check first that the student can see the assignment. Never throws, so
 * pages can show the teacher what went wrong instead of a blank error screen.
 */
export async function loadSnapshotQuestions(assignmentId: string): Promise<SnapshotLoad> {
  try {
    const { data, error } = await createAdminClient()
      .from("assignment_questions")
      .select("snapshot")
      .eq("assignment_id", assignmentId)
      .order("position");
    if (error) throw new Error(`${error.code ?? ""} ${error.message}`.trim());
    const questions = (data ?? []).flatMap((r) => {
      const parsed = SnapshotQuestionSchema.safeParse(r.snapshot);
      return parsed.success ? [parsed.data] : [];
    });
    return { ok: true, questions };
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    console.error("loadSnapshotQuestions failed", { assignmentId, reason });
    return { ok: false, reason };
  }
}
