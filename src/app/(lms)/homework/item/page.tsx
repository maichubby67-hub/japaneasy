"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { LoadProblem } from "@/components/lms/LoadProblem";
import { CoinRewardDialog } from "@/components/student/CoinRewardDialog";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { LoadHomeworkResponse } from "@/domain/homework-api";
import type { CoinReward } from "@/domain/rewards-api";
import { AnswersSchema, AttemptResultsSchema } from "@/domain/schemas";
import { callHomework } from "@/lib/homework-client";
import { rewardsQuery } from "@/lib/student-rewards";
import { getSupabase } from "@/lib/supabase/client";
import { useIdParam } from "@/lib/use-id-param";
import { useProfile } from "@/lib/viewer";
import { studentActions } from "./actions";
import { HomeworkWork } from "./HomeworkWork";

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
  const [coins, setCoins] = useState<CoinReward | null>(null);
  const actions = useMemo(
    () =>
      studentActions(id, (earned) => {
        setCoins(earned);
        void queryClient.invalidateQueries({ queryKey: rewardsQuery.queryKey });
      }),
    [id, queryClient],
  );
  const { data: item } = useQuery({
    queryKey: ["homework", id],
    queryFn: () => loadHomeworkItem(id, profile.id),
    // The page starts from the saved draft, so never open it from an old copy
    // and never swap its data while the student is answering.
    gcTime: 0,
    staleTime: Infinity,
  });
  // Work may have been submitted here: the list shows it when the student goes back.
  useEffect(
    () => () => void queryClient.invalidateQueries({ queryKey: ["homework"], exact: true }),
    [queryClient],
  );

  if (item === undefined) return <Loading />;
  if (item === null) notFound();
  const { assignment, loaded, attempt, draft } = item;
  if (!loaded.ok) return <LoadProblem reason={loaded.reason} />;
  const { questions, exercises } = loaded.data;
  const submittedAnswers = AnswersSchema.safeParse(attempt?.answers);
  const draftAnswers = AnswersSchema.safeParse(draft?.answers);
  // Empty until the single questions are submitted.
  const perQuestion = AttemptResultsSchema.safeParse(attempt?.results).data ?? [];

  return (
    <>
      {attempt && attempt.override_score !== null && (
        <p className="sticker p-4 font-bold">{LMS.teacherScore(attempt.override_score, attempt.max_score)}</p>
      )}
      <HomeworkWork
        assignment={assignment}
        questions={questions}
        exercises={exercises}
        singlesResult={
          perQuestion.length > 0
            ? { score: perQuestion.filter((p) => p.correct).length, maxScore: perQuestion.length, perQuestion }
            : null
        }
        initialAnswers={{ ...draftAnswers.data, ...submittedAnswers.data }}
        actions={actions}
        backHref={ROUTES.homework}
      />
      {coins && (
        <CoinRewardDialog
          reward={coins}
          onClose={() => setCoins(null)}
        />
      )}
    </>
  );
}
