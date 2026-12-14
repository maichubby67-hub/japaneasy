"use client";

import Link from "next/link";
import { useState } from "react";
import { Mascot } from "@/components/Mascot";
import { QuestionCard } from "@/components/QuestionCard";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { GradeResult } from "@/domain/grading";
import type { Answer, PublicQuestion } from "@/domain/types";

export type SubmitHomework = (input: {
  assignmentId: string;
  answers: Record<string, Answer>;
}) => Promise<{ ok: true; result: GradeResult } | { ok: false }>;

interface Props {
  assignmentId: string;
  /** Server action that grades: saves an attempt for students, nothing for the teacher preview. */
  submitAction: SubmitHomework;
  backHref?: string;
  /** Teacher preview: allow trying again after seeing the result. */
  allowRetry?: boolean;
  questions: PublicQuestion[];
  initial: { answers: Record<string, Answer>; result: GradeResult; overrideScore: number | null } | null;
}

export function HomeworkRunner({
  assignmentId,
  submitAction,
  backHref = ROUTES.homework,
  allowRetry = false,
  questions,
  initial,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(initial?.answers ?? {});
  const [result, setResult] = useState<GradeResult | null>(initial?.result ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);

  const allAnswered = questions.every((q) => {
    const a = answers[q.id];
    return a !== undefined && a !== null && a !== "";
  });

  async function submit() {
    setSubmitting(true);
    setError(false);
    const response = await submitAction({ assignmentId, answers });
    setSubmitting(false);
    if (!response.ok) return setError(true);
    setResult(response.result);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const perfect = result && result.score === result.maxScore;

  return (
    <div className="space-y-5">
      {result && (
        <div className="sticker pop flex flex-wrap items-center gap-4 p-5">
          <Mascot
            pose={perfect ? "celebrate" : result.score > 0 ? "thumbsUp" : "comfort"}
            size={88}
          />
          <div>
            <div className="font-head text-3xl font-bold">{LMS.score(result.score, result.maxScore)}</div>
            {initial?.overrideScore != null && (
              <div className="font-bold">{LMS.teacherScore(initial.overrideScore, result.maxScore)}</div>
            )}
          </div>
        </div>
      )}

      {questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          question={q}
          index={i}
          total={questions.length}
          answer={answers[q.id] ?? null}
          onAnswer={(a) => setAnswers((prev) => ({ ...prev, [q.id]: a }))}
          result={result?.perQuestion.find((p) => p.id === q.id)}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3">
        {result ? (
          <>
            {allowRetry && (
              <button
                type="button"
                className="pill bg-accent"
                onClick={() => {
                  setAnswers({});
                  setResult(null);
                }}
              >
                {LMS.tryAgain}
              </button>
            )}
            <Link
              href={backHref}
              className="pill bg-primary"
            >
              {LMS.backToList}
            </Link>
          </>
        ) : (
          <>
            <button
              type="button"
              className="pill bg-primary text-lg"
              disabled={!allAnswered || submitting}
              onClick={submit}
            >
              {submitting ? LMS.submitting : LMS.submit}
            </button>
            {!allAnswered && <span className="text-sm">{LMS.submitNeedAll}</span>}
            {error && <span role="alert">{LMS.errorGeneric}</span>}
          </>
        )}
      </div>
    </div>
  );
}
