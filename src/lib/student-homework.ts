import { queryOptions } from "@tanstack/react-query";
import { homeworkStatus } from "@/domain/homework";
import { getSupabase } from "@/lib/supabase/client";

async function loadHomework(studentId: string) {
  const supabase = getSupabase();
  // RLS returns only published assignments targeted at this student or their class.
  const [{ data: assignments }, { data: attempts }] = await Promise.all([
    supabase.from("assignments").select("id, title, lesson, due_at").order("due_at").throwOnError(),
    supabase
      .from("attempts")
      .select("assignment_id")
      .eq("student_id", studentId)
      .not("completed_at", "is", null)
      .throwOnError(),
  ]);
  const done = new Set(attempts.map((a) => a.assignment_id));
  const now = new Date();
  return assignments.map((a) => ({
    ...a,
    status: homeworkStatus(a.due_at, done.has(a.id), now),
  }));
}

export type StudentHomework = Awaited<ReturnType<typeof loadHomework>>[number];

/** Everything assigned to this student, nearest deadline first. */
export const homeworkQuery = (studentId: string) =>
  queryOptions({ queryKey: ["homework"], queryFn: () => loadHomework(studentId) });
