import type { SupabaseClient } from "@supabase/supabase-js";
import { SnapshotQuestionSchema } from "@/domain/schemas";
import type { Question } from "@/domain/types";
import type { Database } from "./supabase/database.types";

export type SnapshotLoad = { ok: true; questions: Question[] } | { ok: false; reason: string };

/**
 * Frozen questions of an assignment, answers included. RLS lets only the
 * teacher read assignment_questions; for students the `homework` Edge Function
 * calls this with its admin client after checking the assignment is theirs.
 * Never throws, so pages can show what went wrong instead of a blank screen.
 */
export async function loadSnapshotQuestions(
  client: SupabaseClient<Database>,
  assignmentId: string,
): Promise<SnapshotLoad> {
  const { data, error } = await client
    .from("assignment_questions")
    .select("snapshot")
    .eq("assignment_id", assignmentId)
    .order("position");
  if (error) {
    const reason = `${error.code ?? ""} ${error.message}`.trim();
    console.error("loadSnapshotQuestions failed", { assignmentId, reason });
    return { ok: false, reason };
  }
  const questions = data.flatMap((r) => {
    const parsed = SnapshotQuestionSchema.safeParse(r.snapshot);
    return parsed.success ? [parsed.data] : [];
  });
  return { ok: true, questions };
}
