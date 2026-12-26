import { addDays, startOfDay } from "@/domain/calendar";
import { assignmentRecipients, effectiveScore } from "@/domain/homework";
import { workProgress, type WorkProgress } from "@/domain/progress";
import { AnswersSchema, ClassSessionFormSchema, type ClassSessionForm } from "@/domain/schemas";
import type { IsoDate } from "@/domain/types";
import type { Tables } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/client";

/** Postgres error codes the forms explain to the teacher. */
const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

export type CalendarClass = Pick<Tables<"classes">, "id" | "name" | "level">;

export interface CalendarHomework {
  id: string;
  title: string;
  lesson: number;
  dueAt: string;
  assignedAt: string;
  classSessionId: string | null;
  /** Class names it was given to; single students are named when no class was. */
  audience: string;
  recipients: number;
  submitted: number;
}

export interface CalendarSession {
  id: string;
  classId: string;
  className: string;
  level: string;
  lesson: number;
  sessionNo: number;
  teachDate: IsoDate;
  content: string;
  materials: Tables<"session_materials">[];
  homework: CalendarHomework[];
}

export interface CalendarWeek {
  classes: CalendarClass[];
  sessions: CalendarSession[];
  /** Homework due this week. */
  homework: CalendarHomework[];
}

/** Everything on the calendar for one week. `days` is Monday to Sunday. */
export async function loadWeek(days: IsoDate[]): Promise<CalendarWeek> {
  const supabase = getSupabase();
  const first = days[0];
  const last = days[days.length - 1];
  const [{ data: classes }, { data: sessions }, { data: students }] = await Promise.all([
    supabase.from("classes").select("id, name, level").order("created_at").throwOnError(),
    supabase
      .from("class_sessions")
      .select("*")
      .gte("teach_date", first)
      .lte("teach_date", last)
      .neq("status", "cancelled")
      .order("teach_date")
      .order("created_at")
      .throwOnError(),
    supabase.from("profiles").select("id, full_name, email, class_id").eq("role", "student").throwOnError(),
  ]);

  const sessionIds = sessions.map((s) => s.id);
  const columns = "id, title, lesson, due_at, published_at, created_at, class_session_id";
  const [{ data: due }, { data: linked }, { data: materials }] = await Promise.all([
    supabase
      .from("assignments")
      .select(columns)
      .gte("due_at", startOfDay(first))
      .lt("due_at", startOfDay(addDays(last, 1)))
      .order("due_at")
      .throwOnError(),
    supabase.from("assignments").select(columns).in("class_session_id", sessionIds).order("due_at").throwOnError(),
    supabase
      .from("session_materials")
      .select("*")
      .in("class_session_id", sessionIds)
      .order("position")
      .throwOnError(),
  ]);

  const assignments = [...new Map([...due, ...linked].map((a) => [a.id, a])).values()];
  const assignmentIds = assignments.map((a) => a.id);
  const [{ data: targets }, { data: attempts }] = await Promise.all([
    supabase
      .from("assignment_targets")
      .select("assignment_id, class_id, student_id")
      .in("assignment_id", assignmentIds)
      .throwOnError(),
    supabase.from("attempts").select("assignment_id, student_id").in("assignment_id", assignmentIds).throwOnError(),
  ]);

  const classById = new Map(classes.map((c) => [c.id, c]));
  const homeworkById = new Map(
    assignments.map((a): [string, CalendarHomework] => {
      const own = targets.filter((t) => t.assignment_id === a.id);
      const recipients = assignmentRecipients(own, students);
      const recipientIds = new Set(recipients.map((s) => s.id));
      const classNames = own.flatMap((t) => (t.class_id ? [classById.get(t.class_id)?.name ?? ""] : []));
      return [
        a.id,
        {
          id: a.id,
          title: a.title,
          lesson: a.lesson,
          dueAt: a.due_at,
          assignedAt: a.published_at ?? a.created_at,
          classSessionId: a.class_session_id,
          audience: (classNames.length > 0 ? classNames : recipients.map((s) => s.full_name || s.email)).join(", "),
          recipients: recipients.length,
          submitted: attempts.filter((t) => t.assignment_id === a.id && recipientIds.has(t.student_id)).length,
        },
      ];
    }),
  );
  const homeworkFor = (rows: { id: string }[]) => rows.flatMap((r) => homeworkById.get(r.id) ?? []);

  return {
    classes,
    sessions: sessions.map((s) => ({
      id: s.id,
      classId: s.class_id,
      className: classById.get(s.class_id)?.name ?? "",
      level: classById.get(s.class_id)?.level ?? "",
      lesson: s.lesson,
      sessionNo: s.session_no,
      teachDate: s.teach_date,
      content: s.content,
      materials: materials.filter((m) => m.class_session_id === s.id),
      homework: homeworkFor(linked.filter((a) => a.class_session_id === s.id)),
    })),
    homework: homeworkFor(due),
  };
}

export interface StudentWork {
  id: string;
  name: string;
  submittedAt: string | null;
  work: WorkProgress;
}

export interface HomeworkProgress {
  linkedSession: { lesson: number; sessionNo: number } | null;
  students: StudentWork[];
}

/** Progress of one homework only, never mixed with other work of the class. */
export async function loadHomeworkProgress(homework: CalendarHomework): Promise<HomeworkProgress> {
  const supabase = getSupabase();
  const [{ data: targets }, { data: attempts }, { data: drafts }, { data: students }, { count }, { data: session }] =
    await Promise.all([
      supabase.from("assignment_targets").select("class_id, student_id").eq("assignment_id", homework.id).throwOnError(),
      supabase.from("attempts").select("student_id, answers, score, override_score, submitted_at").eq("assignment_id", homework.id).throwOnError(),
      supabase.from("attempt_drafts").select("student_id, answers").eq("assignment_id", homework.id).throwOnError(),
      supabase
        .from("profiles")
        .select("id, full_name, email, class_id")
        .eq("role", "student")
        .order("full_name")
        .throwOnError(),
      supabase
        .from("assignment_questions")
        .select("question_id", { count: "exact", head: true })
        .eq("assignment_id", homework.id)
        .throwOnError(),
      homework.classSessionId
        ? supabase
            .from("class_sessions")
            .select("lesson, session_no")
            .eq("id", homework.classSessionId)
            .maybeSingle()
            .throwOnError()
        : Promise.resolve({ data: null }),
    ]);

  const attemptOf = new Map(attempts.map((a) => [a.student_id, a]));
  const draftOf = new Map(drafts.map((d) => [d.student_id, d]));
  return {
    linkedSession: session ? { lesson: session.lesson, sessionNo: session.session_no } : null,
    students: assignmentRecipients(targets, students).map((s) => {
      const attempt = attemptOf.get(s.id);
      const answers = AnswersSchema.safeParse((attempt ?? draftOf.get(s.id))?.answers);
      return {
        id: s.id,
        name: s.full_name || s.email,
        submittedAt: attempt?.submitted_at ?? null,
        work: workProgress({
          total: count ?? 0,
          answers: answers.success ? answers.data : null,
          score: attempt ? effectiveScore(attempt) : null,
        }),
      };
    }),
  };
}

export type SaveResult = { ok: true; id: string } | { ok: false; reason: "invalid" | "exists" | "failed" };

/** Create (no id) or update a teaching session together with its links. */
export async function saveClassSession(id: string | null, input: ClassSessionForm): Promise<SaveResult> {
  const parsed = ClassSessionFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const supabase = getSupabase();
  const { classId, lesson, sessionNo, teachDate, content, materials } = parsed.data;
  const row = { class_id: classId, lesson, session_no: sessionNo, teach_date: teachDate, content };
  const { data: saved, error } = await (id
    ? supabase.from("class_sessions").update(row).eq("id", id)
    : supabase.from("class_sessions").insert(row)
  )
    .select("id")
    .single();
  if (error) return { ok: false, reason: error.code === UNIQUE_VIOLATION ? "exists" : "failed" };

  // Save the links in the form first, then drop the ones the teacher removed.
  const upserted = await supabase
    .from("session_materials")
    .upsert(materials.map((m, position) => ({ ...m, class_session_id: saved.id, position })));
  if (upserted.error) return { ok: false, reason: "failed" };
  const stale = supabase.from("session_materials").delete().eq("class_session_id", saved.id);
  const removed = await (materials.length > 0
    ? stale.not("id", "in", `(${materials.map((m) => m.id).join(",")})`)
    : stale);
  return removed.error ? { ok: false, reason: "failed" } : { ok: true, id: saved.id };
}

export type RemoveResult = "removed" | "blocked" | "failed";

/** Remove a session from the calendar; refused once homework or a live class points to it. */
export async function deleteClassSession(id: string): Promise<RemoveResult> {
  const { error } = await getSupabase().from("class_sessions").delete().eq("id", id);
  if (!error) return "removed";
  return error.code === FOREIGN_KEY_VIOLATION ? "blocked" : "failed";
}
