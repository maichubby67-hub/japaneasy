import "server-only";
import { z } from "zod";
import { SnapshotQuestionSchema } from "@/domain/schemas";
import type { Question } from "@/domain/types";
import { createAdminClient } from "./supabase/admin";

/**
 * Frozen questions of an assignment, answers included. Reads with the service
 * role because students have no RLS access to assignment_questions; callers
 * must check first that the student can see the assignment.
 */
export async function loadSnapshotQuestions(assignmentId: string): Promise<Question[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("assignment_questions")
    .select("snapshot")
    .eq("assignment_id", assignmentId)
    .order("position");
  return z.array(SnapshotQuestionSchema).parse((data ?? []).map((r) => r.snapshot));
}
