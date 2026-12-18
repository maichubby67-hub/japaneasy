import { notFound } from "next/navigation";
import { LMS } from "@/constants/labels.vi";
import { toPublicQuestion } from "@/domain/questions";
import { AnswersSchema, AttemptResultsSchema } from "@/domain/schemas";
import type { Answer } from "@/domain/types";
import { requireStudent } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { loadSnapshotQuestions } from "@/lib/homework";
import { saveDraft, submitAttempt } from "./actions";
import { LoadProblem } from "@/components/lms/LoadProblem";
import { HomeworkRunner } from "./HomeworkRunner";

export default async function HomeworkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireStudent();
  // RLS hides assignments that are unpublished or not assigned to this student.
  const { data: assignment } = await supabase
    .from("assignments")
    .select("id, title, lesson, due_at")
    .eq("id", id)
    .maybeSingle();
  if (!assignment) notFound();

  const [loaded, { data: attempt }, { data: draft }] = await Promise.all([
    loadSnapshotQuestions(id),
    supabase.from("attempts").select("*").eq("assignment_id", id).eq("student_id", profile.id).maybeSingle(),
    // Missing table (migration not run yet) just means no draft.
    supabase.from("attempt_drafts").select("answers").eq("assignment_id", id).eq("student_id", profile.id).maybeSingle(),
  ]);
  const results = attempt ? AttemptResultsSchema.safeParse(attempt.results) : null;
  const draftAnswers = draft ? AnswersSchema.safeParse(draft.answers) : null;

  if (!loaded.ok) return <LoadProblem reason={loaded.reason} />;
  const questions = loaded.questions;

  return (
    <>
      <header className="sticker p-5">
        <p className="text-sm font-bold">{LMS.lessonLabel(assignment.lesson)}</p>
        <h1 className="font-head text-3xl font-bold">{assignment.title}</h1>
        <p className="font-bold">{LMS.due(formatDateTime(assignment.due_at))}</p>
        {attempt && <p>{LMS.alreadySubmitted}</p>}
      </header>
      <HomeworkRunner
        assignmentId={assignment.id}
        submitAction={submitAttempt}
        saveDraftAction={saveDraft}
        draftAnswers={draftAnswers?.success ? draftAnswers.data : null}
        // Answers are stripped here; correct answers reach the browser only after submitting.
        questions={questions.map(toPublicQuestion)}
        initial={
          attempt && results?.success
            ? {
                answers: attempt.answers as Record<string, Answer>,
                result: { score: attempt.score, maxScore: attempt.max_score, perQuestion: results.data },
                overrideScore: attempt.override_score,
              }
            : null
        }
      />
    </>
  );
}
