import { queryOptions } from "@tanstack/react-query";
import { courseProgress, type Level } from "@/domain/progress";
import type { IsoDate } from "@/domain/types";
import type { Tables } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/client";

export type Material = Tables<"session_materials">;

export interface CourseSession {
  id: string;
  lesson: number;
  sessionNo: number;
  teachDate: IsoDate;
  content: string;
  materials: Material[];
}

export interface Course {
  level: Level;
  /** In teaching order. */
  sessions: CourseSession[];
  progress: ReturnType<typeof courseProgress>;
}

async function loadCourse(classId: string, today: IsoDate): Promise<Course> {
  const supabase = getSupabase();
  // RLS returns only the student's own class.
  const [{ data: own }, { data: sessions }, { data: materials }] = await Promise.all([
    supabase.from("classes").select("level").eq("id", classId).single().throwOnError(),
    supabase
      .from("class_sessions")
      .select("id, lesson, session_no, teach_date, content")
      .eq("class_id", classId)
      .neq("status", "cancelled")
      .order("teach_date")
      .order("session_no")
      .throwOnError(),
    supabase
      .from("session_materials")
      .select("*, class_sessions!inner(class_id)")
      .eq("class_sessions.class_id", classId)
      .order("position")
      .throwOnError(),
  ]);
  const level: Level = own.level === "N5" ? "N5" : "N4";
  return {
    level,
    sessions: sessions.map((s) => ({
      id: s.id,
      lesson: s.lesson,
      sessionNo: s.session_no,
      teachDate: s.teach_date,
      content: s.content,
      materials: materials.filter((m) => m.class_session_id === s.id),
    })),
    progress: courseProgress(
      sessions.map((s) => ({ lesson: s.lesson, date: s.teach_date })),
      today,
      level,
    ),
  };
}

/** Schedule and materials of the student's class; null while they are in no class. */
export const courseQuery = (classId: string | null, today: IsoDate) =>
  queryOptions({
    queryKey: ["course", classId, today],
    queryFn: () => (classId ? loadCourse(classId, today) : null),
  });
