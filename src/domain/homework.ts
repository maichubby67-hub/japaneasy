export type HomeworkStatus = "done" | "overdue" | "todo";

/** Deadline rule: submitted wins; otherwise overdue once the due time has passed. */
export function homeworkStatus(dueAt: string, submitted: boolean, now: Date): HomeworkStatus {
  if (submitted) return "done";
  return new Date(dueAt).getTime() < now.getTime() ? "overdue" : "todo";
}

export interface TargetRow {
  class_id: string | null;
  student_id: string | null;
}

/** Students who receive an assignment: members of targeted classes plus named students. */
export function assignmentRecipients<S extends { id: string; class_id: string | null }>(
  targets: TargetRow[],
  students: S[],
): S[] {
  const classIds = new Set(targets.flatMap((t) => (t.class_id ? [t.class_id] : [])));
  const studentIds = new Set(targets.flatMap((t) => (t.student_id ? [t.student_id] : [])));
  return students.filter(
    (s) => studentIds.has(s.id) || (s.class_id !== null && classIds.has(s.class_id)),
  );
}

/** The score that counts: the teacher's override when set, otherwise the automatic one. */
export function effectiveScore(attempt: { score: number; override_score: number | null }): number {
  return attempt.override_score ?? attempt.score;
}

/** A valid date strictly after `now` (used for homework due dates). */
export function isFutureDate(date: Date, now: Date = new Date()): boolean {
  return !Number.isNaN(date.getTime()) && date.getTime() > now.getTime();
}
