import { PORTAL } from "@/constants/labels.vi";
import type { PlannedStep, ReviewKind, StoredStep } from "@/domain/course-schedule";
import type { IsoDate } from "@/domain/types";
import { getSupabase } from "@/lib/supabase/client";

export interface StoredCourse {
  steps: StoredStep[];
  /** Topics the teacher wrote, by "lesson/session": a session that moves keeps its own. */
  contents: Map<string, string>;
}

const contentKey = (lesson: number, sessionNo: number) => `${lesson}/${sessionNo}`;

/** Everything of one class that is on the calendar, whatever its date. */
export async function loadStoredCourse(classId: string): Promise<StoredCourse> {
  const supabase = getSupabase();
  const [{ data: sessions }, { data: reviews }] = await Promise.all([
    supabase
      .from("class_sessions")
      .select("lesson, session_no, teach_date, status, content")
      .eq("class_id", classId)
      .throwOnError(),
    supabase
      .from("class_reviews")
      .select("kind, first_lesson, last_lesson, teach_date")
      .eq("class_id", classId)
      .throwOnError(),
  ]);
  return {
    steps: [
      ...sessions.map((s) => ({
        step: { kind: "session" as const, lesson: s.lesson, sessionNo: s.session_no },
        day: s.teach_date,
        planned: s.status === "planned",
      })),
      ...reviews.map((r) => ({
        step: { kind: r.kind, firstLesson: r.first_lesson, lastLesson: r.last_lesson },
        day: r.teach_date,
        planned: true,
      })),
    ],
    contents: new Map(sessions.map((s) => [contentKey(s.lesson, s.session_no), s.content])),
  };
}

/**
 * Put the plan on the calendar. Rows are matched by lesson, so saving again
 * after a failure only finishes the work. Nothing is ever deleted.
 */
export async function saveCourseSchedule(
  classId: string,
  plan: readonly PlannedStep[],
  contents: StoredCourse["contents"],
): Promise<boolean> {
  const supabase = getSupabase();
  const changed = plan.filter((p) => p.change !== "keep");
  const topics: Record<number, string> = PORTAL.sessionTopics;
  const sessions = changed.flatMap(({ step, day }) =>
    step.kind === "session"
      ? [
          {
            class_id: classId,
            lesson: step.lesson,
            session_no: step.sessionNo,
            teach_date: day,
            content: contents.get(contentKey(step.lesson, step.sessionNo)) ?? topics[step.sessionNo],
          },
        ]
      : [],
  );
  const reviews = changed.flatMap(({ step, day }) =>
    step.kind === "session"
      ? []
      : [
          {
            class_id: classId,
            kind: step.kind,
            first_lesson: step.firstLesson,
            last_lesson: step.lastLesson,
            teach_date: day,
          },
        ],
  );
  const results = await Promise.all([
    ...(sessions.length > 0
      ? [supabase.from("class_sessions").upsert(sessions, { onConflict: "class_id,lesson,session_no" })]
      : []),
    ...(reviews.length > 0
      ? [supabase.from("class_reviews").upsert(reviews, { onConflict: "class_id,kind,last_lesson" })]
      : []),
  ]);
  return results.every((r) => !r.error);
}

export interface CalendarReview {
  id: string;
  classId: string;
  kind: ReviewKind;
  firstLesson: number;
  lastLesson: number;
  teachDate: IsoDate;
}

/** Reviews and exams between two days; RLS limits a student to their own class. */
export async function loadReviews(first: IsoDate, last: IsoDate): Promise<CalendarReview[]> {
  const { data } = await getSupabase()
    .from("class_reviews")
    .select("id, class_id, kind, first_lesson, last_lesson, teach_date")
    .gte("teach_date", first)
    .lte("teach_date", last)
    .order("teach_date")
    .throwOnError();
  return data.map((r) => ({
    id: r.id,
    classId: r.class_id,
    kind: r.kind,
    firstLesson: r.first_lesson,
    lastLesson: r.last_lesson,
    teachDate: r.teach_date,
  }));
}

export async function moveReview(id: string, day: IsoDate): Promise<boolean> {
  const { error } = await getSupabase().from("class_reviews").update({ teach_date: day }).eq("id", id);
  return !error;
}

export async function deleteReview(id: string): Promise<boolean> {
  const { error } = await getSupabase().from("class_reviews").delete().eq("id", id);
  return !error;
}
