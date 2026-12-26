"use client";

import { useQuery } from "@tanstack/react-query";
import { Loading } from "@/components/lms/Loading";
import { Ribbon } from "@/components/Ribbon";
import { LMS } from "@/constants/labels.vi";
import { getSupabase } from "@/lib/supabase/client";
import { AssignmentForm } from "./AssignmentForm";

async function loadFormOptions() {
  const supabase = getSupabase();
  const [{ data: questions }, { data: classes }, { data: students }] = await Promise.all([
    supabase
      .from("questions")
      .select("id, lesson, session, skill, kind, prompt")
      // Workbook exercises are assigned as whole exercises, not single questions.
      .in("source", ["seed", "pdf", "manual"])
      .order("lesson")
      .order("session")
      .order("created_at")
      .throwOnError(),
    supabase.from("classes").select("id, name").order("created_at").throwOnError(),
    supabase.from("profiles").select("id, full_name, email").eq("role", "student").order("full_name").throwOnError(),
  ]);
  return { questions, classes, students: students.map((s) => ({ id: s.id, name: s.full_name || s.email })) };
}

export default function NewAssignmentPage() {
  const { data } = useQuery({ queryKey: ["assignments", "new"], queryFn: loadFormOptions });
  if (!data) return <Loading />;

  return (
    <section className="sticker space-y-4 p-6">
      <Ribbon n={1}>{LMS.newAssignment}</Ribbon>
      <AssignmentForm
        questions={data.questions}
        classes={data.classes}
        students={data.students}
      />
    </section>
  );
}
