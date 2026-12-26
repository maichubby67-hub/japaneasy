import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildExercises,
  WorkbookQuestionSchema,
  type HomeworkExercise,
  type WorkbookAnswers,
  type WorkbookQuestion,
} from "@/domain/homework-exercises";
import { SnapshotQuestionSchema } from "@/domain/schemas";
import type { Question } from "@/domain/types";
import type { Database } from "./supabase/database.types";

export interface Snapshot {
  /** Single questions, submitted together. */
  singles: Question[];
  /** Questions of whole workbook exercises. */
  workbook: WorkbookQuestion[];
}
export type SnapshotLoad = { ok: true; snapshot: Snapshot } | { ok: false; reason: string };

/**
 * Frozen questions of an assignment, answers included. RLS lets only the
 * teacher read assignment_questions; for students the `homework` Edge Function
 * calls this with its admin client after checking the assignment is theirs.
 * Never throws, so pages can show what went wrong instead of a blank screen.
 */
export async function loadSnapshot(client: SupabaseClient<Database>, assignmentId: string): Promise<SnapshotLoad> {
  const { data, error } = await client
    .from("assignment_questions")
    .select("snapshot")
    .eq("assignment_id", assignmentId)
    .order("position");
  if (error) {
    const reason = `${error.code ?? ""} ${error.message}`.trim();
    console.error("loadSnapshot failed", { assignmentId, reason });
    return { ok: false, reason };
  }
  const snapshot: Snapshot = { singles: [], workbook: [] };
  for (const { snapshot: row } of data) {
    const workbook = WorkbookQuestionSchema.safeParse(row);
    const single = SnapshotQuestionSchema.safeParse(row);
    if (workbook.success) snapshot.workbook.push(workbook.data);
    else if (single.success) snapshot.singles.push(single.data);
    // Leaving a question out would let a student "finish" a homework with a hole in it.
    else return { ok: false, reason: "a question could not be read" };
  }
  return { ok: true, snapshot };
}

/** The workbook exercises of an assignment, with answer keys only where already submitted. */
export async function loadExercises(
  client: SupabaseClient<Database>,
  questions: readonly WorkbookQuestion[],
  answers: WorkbookAnswers,
): Promise<HomeworkExercise[]> {
  if (questions.length === 0) return [];
  const { data: headers } = await client
    .from("exercises")
    .select("id, part, title, instruction, layout")
    .in("id", [...new Set(questions.map((q) => q.exerciseId))])
    .throwOnError();
  return buildExercises(questions, headers, answers);
}
