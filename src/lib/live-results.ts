import { getSupabase } from "@/lib/supabase/client";

export interface LiveResultsData {
  /** Questions that were asked. */
  questions: number;
  /** Students who were in the live class, by name. */
  students: { id: string; name: string; right: number }[];
}

/** Right answers per student over every live class held in one teaching session. */
export async function loadLiveResults(classSessionId: string): Promise<LiveResultsData> {
  const supabase = getSupabase();
  const { data: lives } = await supabase
    .from("live_sessions")
    .select("id")
    .eq("class_session_id", classSessionId)
    .throwOnError();
  if (lives.length === 0) return { questions: 0, students: [] };
  const liveIds = lives.map((l) => l.id);
  const [{ data: questions }, { data: participants }] = await Promise.all([
    supabase
      .from("live_questions")
      .select("id")
      .in("live_session_id", liveIds)
      .not("opened_at", "is", null)
      .throwOnError(),
    supabase.from("live_participants").select("student_id").in("live_session_id", liveIds).throwOnError(),
  ]);
  const studentIds = [...new Set(participants.map((p) => p.student_id))];
  const [{ data: profiles }, answers] = await Promise.all([
    supabase.from("profiles").select("id, full_name").in("id", studentIds).order("full_name").throwOnError(),
    // One request per question keeps each one far below the row limit of the API.
    Promise.all(
      questions.map((q) =>
        supabase
          .from("student_answers")
          .select("student_id, score, max_score")
          .eq("live_question_id", q.id)
          .throwOnError(),
      ),
    ),
  ]);
  const right = answers.flatMap(({ data }) => data).filter((a) => a.score === a.max_score);
  return {
    questions: questions.length,
    students: profiles.map((p) => ({
      id: p.id,
      name: p.full_name,
      right: right.filter((a) => a.student_id === p.id).length,
    })),
  };
}
