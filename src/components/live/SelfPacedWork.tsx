"use client";

import { useState } from "react";
import { WorkbookGroupView } from "@/components/exams/WorkbookGroupView";
import { Loading } from "@/components/lms/Loading";
import { EXAM, LIVE } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { isEnded, type LiveRoom, type LiveStudentExercise } from "@/domain/live-class";
import type { WorkbookAnswer } from "@/domain/workbook";
import { loadDraft, saveDraft } from "@/lib/exam-store";
import { useStudentWork, useSubmitExercise } from "@/lib/live-class";
import { useProfile } from "@/lib/viewer";
import { LiveStage } from "./LiveStage";

type Answers = Record<string, WorkbookAnswer>;

/** The student's screen of a self-paced class: every exercise at once, handed in one by one. */
export function SelfPacedWork({ room }: { room: LiveRoom }) {
  const { id: studentId } = useProfile();
  const { data: exercises } = useStudentWork(room);
  const draftId = `live/${room.id}`;
  // A page opened again in the middle of class goes on where it was.
  const [drafts, setDrafts] = useState<Answers>(() => loadDraft(studentId, draftId));
  if (!exercises) return <Loading />;

  const submitted = exercises.filter((e) => e.submitted).length;
  const state = isEnded(room) ? LIVE.ended : room.status === "paused" ? LIVE.teacherPaused : null;

  function change(id: string, answer: WorkbookAnswer) {
    const next = { ...drafts, [id]: answer };
    setDrafts(next);
    saveDraft(studentId, draftId, next);
  }

  return (
    <LiveStage
      title={LIVE.title}
      exitHref={ROUTES.homework}
      status={
        <>
          <strong className="shrink-0 text-lg">{EXAM.exercisesDone(submitted, exercises.length)}</strong>
          <nav
            aria-label={LIVE.questionStrip}
            className="flex min-w-0 max-w-full gap-1.5 overflow-x-auto p-1"
          >
            {exercises.map((e, i) => (
              <a
                key={e.group.id}
                href={`#${e.group.id}`}
                aria-label={LIVE.exerciseN(i + 1)}
                className={`grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] font-bold ${e.revealed ? "border-[color:var(--line-strong)] bg-stripe" : e.submitted ? "border-[color:var(--pick-line)] bg-[color:var(--pick)]" : "border-[color:var(--line-strong)] bg-surface"}`}
              >
                {i + 1}
              </a>
            ))}
          </nav>
          {state && (
            <strong
              role="status"
              className="chip shrink-0 bg-[color:var(--pick)]"
            >
              {state}
            </strong>
          )}
        </>
      }
    >
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {exercises.map((exercise) => (
          <Exercise
            key={exercise.group.id}
            sessionId={room.id}
            exercise={exercise}
            drafts={drafts}
            isOpen={room.status === "active"}
            onAnswer={change}
          />
        ))}
      </div>
    </LiveStage>
  );
}

interface ExerciseProps {
  sessionId: string;
  exercise: LiveStudentExercise;
  drafts: Answers;
  isOpen: boolean;
  onAnswer: (id: string, answer: WorkbookAnswer) => void;
}

function Exercise({ sessionId, exercise, drafts, isOpen, onAnswer }: ExerciseProps) {
  const submit = useSubmitExercise(sessionId);
  const { group, firstNumber, submitted, revealed } = exercise;
  // Handed in and not shown yet, or shown before it was handed in; otherwise the score or the submit button.
  const notice = submitted && !revealed ? LIVE.waitingForKey : !submitted && revealed ? LIVE.missed : undefined;
  const canAnswer = isOpen && !submit.isPending;

  function send() {
    submit.mutate(
      group.items.flatMap(({ id }) => {
        const answer = drafts[id];
        if (typeof answer !== "number" && !Array.isArray(answer)) return [];
        return [{ id: crypto.randomUUID(), liveQuestionId: id, answer }];
      }),
    );
  }

  return (
    <fieldset
      disabled={!revealed && !submitted && !canAnswer}
      className="min-w-0"
    >
      <WorkbookGroupView
        group={group}
        numberOf={new Map(group.items.map((item, i) => [item.id, firstNumber + i]))}
        // After the reveal only what reached the server counts.
        answers={submitted ?? (revealed ? {} : drafts)}
        locked={revealed}
        notice={notice}
        submitting={submit.isPending}
        problem={submit.isError || submit.data === false ? LIVE.sendFailed : null}
        onAnswer={onAnswer}
        onSubmit={send}
      />
    </fieldset>
  );
}
