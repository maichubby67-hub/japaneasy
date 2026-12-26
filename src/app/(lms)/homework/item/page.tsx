"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { useCallback } from "react";
import { Loading } from "@/components/lms/Loading";
import { LoadProblem } from "@/components/lms/LoadProblem";
import { LMS } from "@/constants/labels.vi";
import type { LoadHomeworkResponse } from "@/domain/homework-api";
import { AnswersSchema, AttemptResultsSchema, type SubmitAttemptInput } from "@/domain/schemas";
import type { Answer } from "@/domain/types";
import { formatDateTime } from "@/lib/format";
import { callHomework } from "@/lib/homework-client";
import { getSupabase } from "@/lib/supabase/client";
import { useIdParam } from "@/lib/use-id-param";
import { useProfile } from "@/lib/viewer";
import { saveDraft, submitAttempt } from "./actions";
import { HomeworkRunner } from "./HomeworkRunner";

async function loadHomeworkItem(id: string, studentId: string) {
  const supabase = getSupabase();
  // RLS hides assignments that are unpublished or not assigned to this student.
  const { data: assignment } = await supabase
    .from("assignments")
    .select("id, title, lesson, due_at")
    .eq("id", id)
    .maybeSingle()
    .throwOnError();
  if (!assignment) return null;

  const [loaded, { data: attempt }, { data: draft }] = await Promise.all([
    // Questions arrive without answers; correct answers come back only after submitting.
    callHomework<LoadHomeworkResponse>({ action: "load", assignmentId: id }),
    supabase
      .from("attempts")
      .select("*")
      .eq("assignment_id", id)
      .eq("student_id", studentId)
      .maybeSingle()
      .throwOnError(),
    supabase
      .from("attempt_drafts")
      .select("answers")
      .eq("assignment_id", id)
      .eq("student_id", studentId)
      .maybeSingle()
      .throwOnError(),
  ]);
  return { assignment, loaded, attempt, draft };
}

export default function HomeworkPage() {
  const id = useIdParam();
  const profile = useProfile();
  const queryClient = useQueryClient();
  const { data: item } = useQuery({
    queryKey: ["homework", id],
    queryFn: () => loadHomeworkItem(id, profile.id),
    // The runner starts from the saved draft, so never open it from an old copy
    // and never swap its data while the student is answering.
    gcTime: 0,
    staleTime: Infinity,
  });
  const submit = useCallback(
    async (input: SubmitAttemptInput) => {
      const response = await submitAttempt(input);
      if (response.ok) void queryClient.invalidateQueries({ queryKey: ["homework"], exact: true });
      return response;
    },
    [queryClient],
  );

  if (item === undefined) return <Loading />;
  if (item === null) notFound();
  const { assignment, loaded, attempt, draft } = item;
  if (!loaded.ok) return <LoadProblem reason={loaded.reason} />;
  const { questions } = loaded.data;
  const results = attempt ? AttemptResultsSchema.safeParse(attempt.results) : null;
  const draftAnswers = draft ? AnswersSchema.safeParse(draft.answers) : null;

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
        submitAction={submit}
        saveDraftAction={saveDraft}
        draftAnswers={draftAnswers?.success ? draftAnswers.data : null}
        questions={questions}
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
