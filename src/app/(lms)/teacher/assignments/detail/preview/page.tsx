"use client";

import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { HomeworkWork } from "@/app/(lms)/homework/item/HomeworkWork";
import { Loading } from "@/components/lms/Loading";
import { LoadProblem } from "@/components/lms/LoadProblem";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { toPublicQuestion } from "@/domain/questions";
import { loadExercises, loadSnapshot } from "@/lib/homework";
import { getSupabase } from "@/lib/supabase/client";
import { useIdParam } from "@/lib/use-id-param";
import { previewActions } from "./actions";

async function loadPreview(id: string) {
  const supabase = getSupabase();
  const [{ data: assignment }, loaded] = await Promise.all([
    supabase.from("assignments").select("id, title, lesson, due_at").eq("id", id).maybeSingle().throwOnError(),
    loadSnapshot(supabase, id),
  ]);
  if (!assignment) return null;
  if (!loaded.ok) return { assignment, problem: loaded.reason };
  const { snapshot } = loaded;
  return {
    assignment,
    questions: snapshot.singles.map(toPublicQuestion),
    exercises: await loadExercises(supabase, snapshot.workbook, {}),
    actions: previewActions(snapshot),
  };
}

/** The assignment exactly as a student sees it (answers stripped), for the teacher. */
export default function AssignmentPreviewPage() {
  const id = useIdParam();
  const { data } = useQuery({
    queryKey: ["assignments", id, "preview"],
    queryFn: () => loadPreview(id),
    staleTime: Infinity,
  });
  if (data === undefined) return <Loading />;
  if (data === null) notFound();
  if ("problem" in data) return <LoadProblem reason={data.problem ?? ""} />;

  return (
    <>
      <p
        role="status"
        className="sticker bg-accent p-3 font-bold"
      >
        {LMS.previewBanner}
      </p>
      <HomeworkWork
        assignment={data.assignment}
        questions={data.questions}
        exercises={data.exercises}
        singlesResult={null}
        initialAnswers={{}}
        actions={data.actions}
        backHref={ROUTES.teacherAssignment(data.assignment.id)}
        allowRetry
      />
    </>
  );
}
