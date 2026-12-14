export type HomeworkStatus = "done" | "overdue" | "todo";

/** Deadline rule: submitted wins; otherwise overdue once the due time has passed. */
export function homeworkStatus(dueAt: string, submitted: boolean, now: Date): HomeworkStatus {
  if (submitted) return "done";
  return new Date(dueAt).getTime() < now.getTime() ? "overdue" : "todo";
}
