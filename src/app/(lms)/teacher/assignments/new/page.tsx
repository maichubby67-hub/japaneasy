"use client";

import { useQuery } from "@tanstack/react-query";
import { Loading } from "@/components/lms/Loading";
import { Ribbon } from "@/components/Ribbon";
import { SINGLE_QUESTION_SOURCES } from "@/constants/app";
import { LMS } from "@/constants/labels.vi";
import { mainClasses } from "@/domain/workbook";
import { getSupabase } from "@/lib/supabase/client";
import { groupBank } from "@/lib/exercise-bank";
import { useOptionalIdParam, useOptionalLessonParam, useOptionalPartParam } from "@/lib/use-id-param";
import { loadWorkbookOutlines } from "@/lib/workbooks";
import { AssignmentForm } from "./AssignmentForm";

async function loadFormOptions() {
  const supabase = getSupabase();
  const [outlines, { data: questions }, { data: allClasses }, { data: students }, { data: sessions }] = await Promise.all([
    loadWorkbookOutlines(),
    supabase
      .from("questions")
      .select("id, lesson, session, skill, kind, prompt")
      // Workbook exercises are assigned as whole exercises, not single questions.
      .in("source", SINGLE_QUESTION_SOURCES)
      .order("lesson")
      .order("session")
      .order("created_at")
      .throwOnError(),
    supabase.from("classes").select("id, level").order("created_at").throwOnError(),
    supabase.from("profiles").select("id, full_name, email").eq("role", "student").order("full_name").throwOnError(),
    supabase
      .from("class_sessions")
      .select("id, class_id, lesson, session_no, teach_date")
      .neq("status", "cancelled")
      .order("teach_date", { ascending: false })
      .throwOnError(),
  ]);
  const classes = mainClasses(allClasses).map((c) => ({ id: c.id, name: LMS.classOf(c.level) }));
  const classNames = new Map(classes.map((c) => [c.id, c.name]));
  return {
    parts: groupBank(outlines, []).flatMap(({ lesson, parts }) => parts.map((p) => ({ ...p, lesson }))),
    questions,
    classes,
    students: students.map((s) => ({ id: s.id, name: s.full_name || s.email })),
    sessions: sessions.map((s) => ({
      id: s.id,
      classId: s.class_id,
      className: classNames.get(s.class_id) ?? "",
      lesson: s.lesson,
      sessionNo: s.session_no,
      teachDate: s.teach_date,
    })),
  };
}

export default function NewAssignmentPage() {
  const sessionId = useOptionalIdParam();
  const lesson = useOptionalLessonParam();
  const part = useOptionalPartParam();
  const { data } = useQuery({ queryKey: ["assignments", "new"], queryFn: loadFormOptions });
  if (!data) return <Loading />;

  return (
    <section className="sticker space-y-4 p-6">
      <Ribbon n={1}>{LMS.newAssignment}</Ribbon>
      <AssignmentForm
        parts={data.parts}
        questions={data.questions}
        classes={data.classes}
        students={data.students}
        sessions={data.sessions}
        initialSessionId={sessionId}
        initialLesson={lesson}
        initialPart={part}
      />
    </section>
  );
}
