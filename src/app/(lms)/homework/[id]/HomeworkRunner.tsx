"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/Mascot";
import { QuestionCard } from "@/components/QuestionCard";
import { DRAFT_AUTOSAVE_DELAY_MS } from "@/constants/app";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { GradeResult } from "@/domain/grading";
import type { Answer, PublicQuestion } from "@/domain/types";

export type SubmitHomework = (input: {
  assignmentId: string;
  answers: Record<string, Answer>;
}) => Promise<{ ok: true; result: GradeResult } | { ok: false }>;

export type SaveHomeworkDraft = (input: {
  assignmentId: string;
  answers: Record<string, Answer>;
}) => Promise<{ ok: boolean }>;

type DraftStatus = "idle" | "saving" | "saved" | "failed";

interface Props {
  assignmentId: string;
  /** Server action that grades: saves an attempt for students, nothing for the teacher preview. */
  submitAction: SubmitHomework;
  /** Autosaves unsubmitted answers (students only; omitted in the teacher preview). */
  saveDraftAction?: SaveHomeworkDraft;
  /** Answers restored from a saved draft, used when nothing was submitted yet. */
  draftAnswers?: Record<string, Answer> | null;
  backHref?: string;
  /** Teacher preview: allow trying again after seeing the result. */
  allowRetry?: boolean;
  questions: PublicQuestion[];
  initial: { answers: Record<string, Answer>; result: GradeResult; overrideScore: number | null } | null;
}

export function HomeworkRunner({
  assignmentId,
  submitAction,
  saveDraftAction,
  draftAnswers = null,
  backHref = ROUTES.homework,
  allowRetry = false,
  questions,
  initial,
}: Props) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(initial?.answers ?? draftAnswers ?? {});
  const [result, setResult] = useState<GradeResult | null>(initial?.result ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [draftStatus, setDraftStatus] = useState<DraftStatus>("idle");
  // Answers waiting to be autosaved; null when nothing is pending.
  const pendingDraft = useRef<Record<string, Answer> | null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelDraftSave = useCallback(() => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = null;
    pendingDraft.current = null;
  }, []);

  const flushDraft = useCallback(async () => {
    const pending = pendingDraft.current;
    cancelDraftSave();
    if (!saveDraftAction || !pending) return;
    setDraftStatus("saving");
    const response = await saveDraftAction({ assignmentId, answers: pending }).catch(() => ({ ok: false }));
    setDraftStatus(response.ok ? "saved" : "failed");
  }, [assignmentId, cancelDraftSave, saveDraftAction]);

  function changeAnswer(questionId: string, answer: Answer) {
    const next = { ...answers, [questionId]: answer };
    setAnswers(next);
    if (!saveDraftAction || result) return;
    // Debounce: save once the student pauses, not on every keystroke.
    if (draftTimer.current) clearTimeout(draftTimer.current);
    pendingDraft.current = next;
    draftTimer.current = setTimeout(flushDraft, DRAFT_AUTOSAVE_DELAY_MS);
  }

  // Leaving the page (link, sign-out, tab close) saves what is still pending.
  useEffect(() => {
    const onHide = () => void flushDraft();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      void flushDraft();
    };
  }, [flushDraft]);

  const allAnswered = questions.every((q) => {
    const a = answers[q.id];
    return a !== undefined && a !== null && a !== "";
  });

  async function submit() {
    cancelDraftSave();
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
          onAnswer={(a) => changeAnswer(q.id, a)}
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
            {draftStatus !== "idle" && (
              <span
                role="status"
                className="text-sm"
              >
                {LMS.draftStatus[draftStatus]}
              </span>
            )}
            {error && <span role="alert">{LMS.errorGeneric}</span>}
          </>
        )}
      </div>
    </div>
  );
}
