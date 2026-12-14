import { notFound } from "next/navigation";
import { HomeworkRunner } from "@/app/(lms)/homework/[id]/HomeworkRunner";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { toPublicQuestion } from "@/domain/questions";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { loadSnapshotQuestions } from "@/lib/homework";
import { LoadProblem } from "@/components/lms/LoadProblem";
import { gradePreview } from "./actions";

/** The assignment exactly as a student sees it (answers stripped), for the teacher. */
export default async function AssignmentPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: assignment } = await supabase
    .from("assignments")
    .select("id, title, lesson, due_at")
    .eq("id", id)
    .maybeSingle();
  if (!assignment) notFound();
  const loaded = await loadSnapshotQuestions(id);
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
