"use client";

import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { HomeworkRunner } from "@/app/(lms)/homework/item/HomeworkRunner";
import { Loading } from "@/components/lms/Loading";
import { LoadProblem } from "@/components/lms/LoadProblem";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { toPublicQuestion } from "@/domain/questions";
import { formatDateTime } from "@/lib/format";
import { loadSnapshotQuestions } from "@/lib/homework";
import { getSupabase } from "@/lib/supabase/client";
import { useIdParam } from "@/lib/use-id-param";
import { gradePreview } from "./actions";

async function loadPreview(id: string) {
  const supabase = getSupabase();
  const [{ data: assignment }, loaded] = await Promise.all([
    supabase.from("assignments").select("id, title, lesson, due_at").eq("id", id).maybeSingle().throwOnError(),
    loadSnapshotQuestions(supabase, id),
  ]);
  return assignment && { assignment, loaded };
}

/** The assignment exactly as a student sees it (answers stripped), for the teacher. */
export default function AssignmentPreviewPage() {
  const id = useIdParam();
  const { data } = useQuery({ queryKey: ["assignments", id, "preview"], queryFn: () => loadPreview(id) });
  if (data === undefined) return <Loading />;
  if (data === null) notFound();
  const { assignment, loaded } = data;
  if (!loaded.ok) return <LoadProblem reason={loaded.reason} />;
  const questions = loaded.questions;

  return (
    <>
      <p
        role="status"
        className="sticker bg-accent p-3 font-bold"
      >
        {LMS.previewBanner}
      </p>
      <header className="sticker p-5">
        <p className="text-sm font-bold">{LMS.lessonLabel(assignment.lesson)}</p>
        <h1 className="font-head text-3xl font-bold">{assignment.title}</h1>
        <p className="font-bold">{LMS.due(formatDateTime(assignment.due_at))}</p>
      </header>
      <HomeworkRunner
        assignmentId={assignment.id}
        submitAction={gradePreview}
        backHref={ROUTES.teacherAssignment(assignment.id)}
        allowRetry
        questions={questions.map(toPublicQuestion)}
        initial={null}
      />
    </>
  );
}
