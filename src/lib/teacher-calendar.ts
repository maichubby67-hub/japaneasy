import { LMS } from "@/constants/labels.vi";
import { addDays, dayOf, nearestDeadlineSearch, startOfDay } from "@/domain/calendar";
import type { CalendarSyncResponse } from "@/domain/calendar-sync";
import { assignmentRecipients, effectiveScore } from "@/domain/homework";
import { workProgress, type WorkProgress } from "@/domain/progress";
import { AnswersSchema, ClassSessionFormSchema, type ClassSessionForm } from "@/domain/schemas";
import type { IsoDate } from "@/domain/types";
import { JLPT_LEVELS, mainClasses, type JlptLevel } from "@/domain/workbook";
import { loadReviews, type CalendarReview } from "@/lib/course-schedule";
import type { Tables } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/client";
import { callFunction } from "@/lib/supabase/functions";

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
  /** Levels of those classes, e.g. "N4". */
  levels: string;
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

/** The one deadline that matters now for a level (homework is due at the next session). */
export interface LevelDeadline {
  level: JlptLevel["level"];
  homework: CalendarHomework;
}

export interface CalendarWeek {
  classes: CalendarClass[];
  sessions: CalendarSession[];
  /** Reviews and exams this week. */
  reviews: (CalendarReview & { level: string })[];
  /** Homework due this week. */
  homework: CalendarHomework[];
  /** At most one per level, N5 first. */
  nearest: LevelDeadline[];
}

const ASSIGNMENT_COLUMNS = "id, title, lesson, due_at, published_at, created_at, class_session_id";
type AssignmentRow = Pick<
  Tables<"assignments">,
  "id" | "title" | "lesson" | "due_at" | "published_at" | "created_at" | "class_session_id"
>;

/** The nearest deadline given to any of these classes, seen from the week on screen. */
async function findNearestAssignment(
  classIds: string[],
  days: IsoDate[],
  today: IsoDate,
): Promise<AssignmentRow | null> {
  const { from, to, pick } = nearestDeadlineSearch(days, today);
  let query = getSupabase()
    .from("assignments")
    .select(`${ASSIGNMENT_COLUMNS}, assignment_targets!inner(class_id)`)
    .in("assignment_targets.class_id", classIds)
    .gte("due_at", startOfDay(from));
  if (to) query = query.lt("due_at", startOfDay(addDays(to, 1)));
  const { data } = await query
    .order("due_at", { ascending: pick === "first" })
    .limit(1)
    .throwOnError();
  return data[0] ?? null;
}

/** Everything on the calendar for one week. `days` is Monday to Sunday. */
export async function loadWeek(days: IsoDate[], today: IsoDate): Promise<CalendarWeek> {
  const supabase = getSupabase();
  const first = days[0];
  const last = days[days.length - 1];
  const [{ data: allClasses }, { data: sessions }, { data: students }, reviews] = await Promise.all([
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
    loadReviews(first, last),
  ]);

  const classes = mainClasses(allClasses).map((c) => ({ ...c, name: LMS.classOf(c.level) }));
  const sessionIds = sessions.map((s) => s.id);
  const [{ data: due }, { data: linked }, { data: materials }, nearestRows] = await Promise.all([
    supabase
      .from("assignments")
      .select(ASSIGNMENT_COLUMNS)
      .gte("due_at", startOfDay(first))
      .lt("due_at", startOfDay(addDays(last, 1)))
      .order("due_at")
      .throwOnError(),
    supabase
      .from("assignments")
      .select(ASSIGNMENT_COLUMNS)
      .in("class_session_id", sessionIds)
      .order("due_at")
      .throwOnError(),
    supabase
      .from("session_materials")
      .select("*")
      .in("class_session_id", sessionIds)
      .order("position")
      .throwOnError(),
    Promise.all(
      JLPT_LEVELS.map(async ({ level }) => {
        const classIds = classes.filter((c) => c.level === level).map((c) => c.id);
        const row = classIds.length > 0 ? await findNearestAssignment(classIds, days, today) : null;
        return row ? [{ level, row }] : [];
      }),
    ).then((found) => found.flat()),
  ]);

  const assignments: AssignmentRow[] = [
    ...new Map([...due, ...linked, ...nearestRows.map((n) => n.row)].map((a) => [a.id, a])).values(),
  ];
  const assignmentIds = assignments.map((a) => a.id);
  const [{ data: targets }, { data: attempts }] = await Promise.all([
    supabase
      .from("assignment_targets")
      .select("assignment_id, class_id, student_id")
      .in("assignment_id", assignmentIds)
      .throwOnError(),
    supabase
      .from("attempts")
      .select("assignment_id, student_id")
      .in("assignment_id", assignmentIds)
      .not("completed_at", "is", null)
      .throwOnError(),
  ]);

  const classById = new Map(classes.map((c) => [c.id, c]));
  const homeworkById = new Map(
    assignments.map((a): [string, CalendarHomework] => {
      const own = targets.filter((t) => t.assignment_id === a.id);
      const recipients = assignmentRecipients(own, students);
      const recipientIds = new Set(recipients.map((s) => s.id));
      const ownClasses = own.flatMap((t) => (t.class_id ? (classById.get(t.class_id) ?? []) : []));
      const names = ownClasses.length > 0 ? ownClasses.map((c) => c.name) : recipients.map((s) => s.full_name || s.email);
      return [
        a.id,
        {
          id: a.id,
          title: a.title,
          lesson: a.lesson,
          dueAt: a.due_at,
          assignedAt: a.published_at ?? a.created_at,
          classSessionId: a.class_session_id,
          audience: names.join(", "),
          levels: [...new Set(ownClasses.map((c) => c.level))].join(", "),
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
    reviews: reviews.map((r) => ({ ...r, level: classById.get(r.classId)?.level ?? "" })),
    homework: homeworkFor(due),
    nearest: nearestRows.flatMap(({ level, row }) => homeworkFor([row]).map((homework) => ({ level, homework }))),
  };
}

export type DayMark = "session" | "deadline";

/** Which days between `first` and `last` hold something, for the small month calendar. */
export async function loadDayMarks(first: IsoDate, last: IsoDate): Promise<Map<IsoDate, DayMark>> {
  const supabase = getSupabase();
  const [{ data: sessions }, { data: due }, reviews] = await Promise.all([
    supabase
      .from("class_sessions")
      .select("teach_date")
      .gte("teach_date", first)
      .lte("teach_date", last)
      .neq("status", "cancelled")
      .throwOnError(),
    supabase
      .from("assignments")
      .select("due_at")
      .gte("due_at", startOfDay(first))
      .lt("due_at", startOfDay(addDays(last, 1)))
      .throwOnError(),
    loadReviews(first, last),
  ]);
  return new Map<IsoDate, DayMark>([
    ...reviews.map((r) => [r.teachDate, "session"] as const),
    ...sessions.map((s) => [s.teach_date, "session"] as const),
    ...due.map((a) => [dayOf(a.due_at), "deadline"] as const),
  ]);
}

const CALENDAR_SYNC_FUNCTION = "calendar-sync";

/** Copy new and moved teaching sessions from Google Calendar; throws when it could not be read. */
export async function syncGoogleCalendar(): Promise<CalendarSyncResponse> {
  const result = await callFunction<CalendarSyncResponse>(CALENDAR_SYNC_FUNCTION, {});
  if (!result.ok) throw new Error(result.reason);
  return result.data;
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
  const [{ data: targets }, { data: attempts }, { data: drafts }, { data: students }, { data: questions }, { data: session }] =
    await Promise.all([
      supabase.from("assignment_targets").select("class_id, student_id").eq("assignment_id", homework.id).throwOnError(),
      supabase.from("attempts").select("student_id, score, max_score, override_score, completed_at").eq("assignment_id", homework.id).throwOnError(),
      supabase.from("attempt_drafts").select("student_id, answers").eq("assignment_id", homework.id).throwOnError(),
      supabase
        .from("profiles")
        .select("id, full_name, email, class_id")
        .eq("role", "student")
        .order("full_name")
        .throwOnError(),
      supabase
        .from("assignment_questions")
        // A workbook question is worth one point per box; a single question has no points field.
        .select("points:snapshot->points")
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
  const total = questions.reduce((sum, q) => sum + (typeof q.points === "number" ? q.points : 1), 0);
  const draftOf = new Map(drafts.map((d) => [d.student_id, d]));
  return {
    linkedSession: session ? { lesson: session.lesson, sessionNo: session.session_no } : null,
    students: assignmentRecipients(targets, students).map((s) => {
      const attempt = attemptOf.get(s.id);
      const draft = AnswersSchema.safeParse(draftOf.get(s.id)?.answers);
      return {
        id: s.id,
        name: s.full_name || s.email,
        submittedAt: attempt?.completed_at ?? null,
        work: workProgress({
          total,
          attempt: attempt
            ? {
                answered: attempt.max_score,
                correct: effectiveScore(attempt),
                completed: attempt.completed_at !== null,
              }
            : null,
          draft: draft.success ? draft.data : null,
        }),
      };
    }),
  };
}

export interface StudentRow {
  id: string;
  name: string;
  level: string;
  /** Null when the student has nothing due. */
  current: { homework: CalendarHomework; student: StudentWork } | null;
}

/** Every student of every class, each with the nearest homework of their level. */
export async function loadAllStudents(classes: CalendarClass[], nearest: LevelDeadline[]): Promise<StudentRow[]> {
  const [{ data: students }, progress] = await Promise.all([
    getSupabase()
      .from("profiles")
      .select("id, full_name, email, class_id")
      .eq("role", "student")
      .not("class_id", "is", null)
      .order("full_name")
      .throwOnError(),
    Promise.all(nearest.map(async (n) => ({ ...n, students: (await loadHomeworkProgress(n.homework)).students }))),
  ]);
  const levelOf = new Map(classes.map((c) => [c.id, c.level]));
  return students.map((s) => {
    const level = levelOf.get(s.class_id ?? "") ?? "";
    const own = progress.find((p) => p.level === level);
    const student = own?.students.find((w) => w.id === s.id);
    return {
      id: s.id,
      name: s.full_name || s.email,
      level,
      current: own && student ? { homework: own.homework, student } : null,
    };
  });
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
