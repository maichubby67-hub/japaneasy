"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Loading } from "@/components/lms/Loading";
import { Ribbon } from "@/components/Ribbon";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { assignmentRecipients } from "@/domain/homework";
import { formatDateTime } from "@/lib/format";
import { getSupabase } from "@/lib/supabase/client";

async function loadAssignments() {
  const supabase = getSupabase();
  const [{ data: assignments }, { data: targets }, { data: attempts }, { data: students }] = await Promise.all([
    supabase.from("assignments").select("id, title, lesson, due_at").order("due_at", { ascending: false }).throwOnError(),
    supabase.from("assignment_targets").select("assignment_id, class_id, student_id").throwOnError(),
    supabase.from("attempts").select("assignment_id").not("completed_at", "is", null).throwOnError(),
    supabase.from("profiles").select("id, class_id").eq("role", "student").throwOnError(),
  ]);

  return assignments.map((a) => ({
    ...a,
    recipients: assignmentRecipients(
      targets.filter((t) => t.assignment_id === a.id),
      students,
    ).length,
    submitted: attempts.filter((t) => t.assignment_id === a.id).length,
  }));
}

export default function AssignmentsPage() {
  const { data: rows } = useQuery({ queryKey: ["assignments"], queryFn: loadAssignments });
  if (!rows) return <Loading />;

  return (
    <section className="sticker space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Ribbon n={1}>{LMS.assignmentsTitle}</Ribbon>
        <Link
          href={ROUTES.teacherNewAssignment}
          className="pill ml-auto bg-primary"
        >
          {LMS.newAssignment}
        </Link>
      </div>
      {rows.length === 0 && <p>{LMS.assignmentsEmpty}</p>}
      <ul className="space-y-2">
        {rows.map((a) => (
          <li key={a.id}>
            <Link
              href={ROUTES.teacherAssignment(a.id)}
              className="choice flex flex-wrap items-center gap-3"
            >
              <span className="rounded-full border-[3px] border-ink bg-accent px-3 text-sm">
                {LMS.lessonLabel(a.lesson)}
              </span>
              <span className="font-bold">{a.title}</span>
              <span className="ml-auto text-sm">{LMS.due(formatDateTime(a.due_at))}</span>
              <span className="text-sm">{`${LMS.colSubmitted}: ${LMS.submittedCount(a.submitted, a.recipients)}`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
