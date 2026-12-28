"use client";

import { ArrowLeft, Eye, Pause, Play, Square } from "lucide-react";
import { useState } from "react";
import { LIVE } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { exerciseGrade, type LiveTeacherState } from "@/domain/live-class";
import type { useLiveClass, useTeacherLive } from "@/lib/live-class";
import { ClassProgress } from "./ClassProgress";
import { ExerciseReview } from "./ExerciseReview";
import { LiveStage } from "./LiveStage";
import { OnlineCount } from "./OnlineCount";
import { TwoStepButton } from "./TwoStepButton";

interface Props extends Pick<ReturnType<typeof useTeacherLive>, "control" | "reveal" | "isListening"> {
  title: string;
  info: NonNullable<ReturnType<typeof useLiveClass>["data"]>;
  live: LiveTeacherState;
}

/** The teacher's screen while everyone works alone: who has done what, and one exercise at a time to go through. */
export function SelfPacedControl({ title, info, live, control, reveal, isListening }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { room, questions, connected, answers } = live;
  const { students, exercises } = info;
  const isPaused = room.status === "paused";
  const isBusy = control.isPending || reveal.isPending;

  const revealedQuestions = new Set(questions.filter((q) => q.state === "revealed").map((q) => q.id));
  const revealed = new Set(
    exercises.filter((e) => e.group.items.every((i) => revealedQuestions.has(i.id))).map((e) => e.group.id),
  );
  const index = exercises.findIndex((e) => e.group.id === openId);
  const open = exercises[index];
  // The button acts on the exercise on screen, or on all of them from the overview.
  const targets = (open ? [open] : exercises).filter((e) => !revealed.has(e.group.id));
  const submitted = (e: (typeof exercises)[number]) =>
    students.filter((s) => exerciseGrade(e, answers, s.id) !== null).length;
  // Someone who is not in class today keeps nobody waiting.
  const missing = students.filter(
    (s) => connected.includes(s.id) && targets.some((e) => exerciseGrade(e, answers, s.id) === null),
  ).length;

  return (
    <LiveStage
      title={title}
      exitHref={ROUTES.teacher}
      fitScreen
      status={
        <>
          <OnlineCount
            students={students}
            connected={connected}
            isListening={isListening}
          />
          {isPaused && <strong className="chip bg-[color:var(--pick)]">{LIVE.paused}</strong>}
        </>
      }
    >
      <section className="panel flex min-h-0 flex-1 flex-col gap-3 p-4 md:p-5">
        {open ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="pill bg-surface"
                onClick={() => setOpenId(null)}
              >
                <ArrowLeft
                  aria-hidden
                  size={18}
                />
                {LIVE.allExercises}
              </button>
              <strong className="font-head text-xl">{LIVE.exerciseN(index + 1)}</strong>
              <span className="text-lg text-muted">{LIVE.submittedOf(submitted(open), students.length)}</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto lg:[zoom:1.25] 2xl:[zoom:1.8]">
              <ExerciseReview
                key={open.group.id}
                exercise={open}
                revealed={revealed.has(open.group.id)}
                answers={answers}
              />
            </div>
          </>
        ) : (
          <ClassProgress
            students={students}
            connected={connected}
            exercises={exercises}
            answers={answers}
            revealed={revealed}
            onOpen={setOpenId}
          />
        )}
        <div className="mt-auto flex shrink-0 flex-wrap items-center gap-3 border-t border-[color:var(--line)] pt-3">
          {targets.length > 0 ? (
            <TwoStepButton
              key={openId ?? "all"}
              className={open ? "bg-primary px-8 text-xl" : "bg-surface"}
              confirm={LIVE.confirmReveal(missing)}
              cancel={LIVE.cancelReveal}
              disabled={isBusy}
              onConfirm={() => reveal.mutate(targets.flatMap((e) => e.group.items.map((i) => i.id)))}
            >
              <Eye
                aria-hidden
                size={18}
              />
              {open ? LIVE.reveal : LIVE.revealAll}
            </TwoStepButton>
          ) : (
            <strong>{LIVE.revealed}</strong>
          )}
          <button
            type="button"
            className="pill bg-surface"
            disabled={isBusy}
            onClick={() => control.mutate({ action: isPaused ? "resume" : "pause" })}
          >
            {isPaused ? (
              <Play
                aria-hidden
                size={18}
              />
            ) : (
              <Pause
                aria-hidden
                size={18}
              />
            )}
            {isPaused ? LIVE.steps.resume : LIVE.pause}
          </button>
          <TwoStepButton
            confirm={LIVE.confirmEnd}
            cancel={LIVE.keepGoing}
            disabled={isBusy}
            onConfirm={() => control.mutate({ action: "end" })}
          >
            <Square
              aria-hidden
              size={16}
            />
            {LIVE.end}
          </TwoStepButton>
          {(control.isError || reveal.isError) && <span role="alert">{LIVE.actionFailed}</span>}
        </div>
      </section>
    </LiveStage>
  );
}
