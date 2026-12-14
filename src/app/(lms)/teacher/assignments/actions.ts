"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import { createAssignmentSchema, OverrideScoreSchema, type CreateAssignmentInput } from "@/domain/schemas";
import { requireAdmin } from "@/lib/auth";
import { rowToQuestion } from "@/lib/questions";

type Result<T = object> = ({ ok: true } & T) | { ok: false };

/**
 * Publish a homework: freeze the chosen bank questions (with answers) into
 * assignment_questions so later bank edits never change a graded attempt.
 */
export async function createAssignment(input: CreateAssignmentInput): Promise<Result<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const parsed = createAssignmentSchema().safeParse(input);
  if (!parsed.success) return { ok: false };
  const { title, lesson, dueAt, questionIds, targets } = parsed.data;

  const { data: bank } = await supabase.from("questions").select("*").in("id", questionIds);
  const byId = new Map((bank ?? []).map((row) => [row.id, row]));
  if (byId.size !== new Set(questionIds).size) return { ok: false };

  const { data: assignment, error } = await supabase
    .from("assignments")
    .insert({ title, lesson, due_at: dueAt.toISOString(), published_at: new Date().toISOString() })
    .select("id")
    .single();
  if (error || !assignment) return { ok: false };

  const questionRows = questionIds.map((qid, position) => ({
    assignment_id: assignment.id,
    position,
    question_id: qid,
    snapshot: rowToQuestion(byId.get(qid)!),
  }));
  const targetRows = targets.map((t) =>
    t.kind === "class"
      ? { assignment_id: assignment.id, class_id: t.classId }
      : { assignment_id: assignment.id, student_id: t.studentId },
  );
  const [q, t] = await Promise.all([
    supabase.from("assignment_questions").insert(questionRows),
    supabase.from("assignment_targets").insert(targetRows),
  ]);
  if (q.error || t.error) {
    // Cascades to any rows that did get inserted.
    await supabase.from("assignments").delete().eq("id", assignment.id);
    return { ok: false };
  }
  revalidatePath(ROUTES.teacherAssignments);
  return { ok: true, id: assignment.id };
}

/** Teacher's manual grade; empty clears it back to the automatic score. */
export async function overrideScore(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const raw = formData.get("score");
  const parsed = OverrideScoreSchema.safeParse({
    attemptId: formData.get("attemptId"),
    score: raw === "" || raw === null ? null : Number(raw),
  });
  if (!parsed.success) return;
  const { data: current } = await supabase
    .from("attempts")
    .select("max_score")
    .eq("id", parsed.data.attemptId)
    .single();
  if (!current || (parsed.data.score ?? 0) > current.max_score) return;
  const { data: attempt } = await supabase
    .from("attempts")
    .update({ override_score: parsed.data.score })
    .eq("id", parsed.data.attemptId)
    .select("assignment_id")
    .single();
  if (attempt) revalidatePath(ROUTES.teacherAssignment(attempt.assignment_id));
}
