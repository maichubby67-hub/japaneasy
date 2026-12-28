"use client";

import { CheckCircle2, Send, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { LIVE } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { isEnded, type LiveAnswerValue, type LiveRoom } from "@/domain/live-class";
import { isItemAnswered, itemPoints, itemScore } from "@/domain/workbook";
import { useStudentLive } from "@/lib/live-class";
import { LiveQuestion } from "./LiveQuestion";
import { LiveStage } from "./LiveStage";
import { SelfPacedWork } from "./SelfPacedWork";

function Message({ children }: { children: React.ReactNode }) {
  return (
    <section
      role="status"
      className="panel m-auto space-y-4 p-8 text-center font-head text-2xl font-bold"
    >
      {children}
    </section>
  );
}

/** The student's screen of the live class: follows the teacher, or works alone in a self-paced class. */
export function StudentLive() {
  const { state, submit } = useStudentLive();
  if (state.isPending) return <Loading />;
  const live = state.data;
  const room = live?.room;
  const question = room?.question;
  if (room?.mode === "self_paced") {
    return (
      <SelfPacedWork
        key={room.id}
        room={room}
      />
    );
  }

  const body = () => {
    if (!room || isEnded(room)) {
      return (
        <Message>
          <p>{room ? LIVE.ended : LIVE.noClass}</p>
          <Link
            href={ROUTES.homework}
            className="pill bg-primary text-lg"
          >
            {LIVE.toHomework}
          </Link>
        </Message>
      );
    }
    if (!question) return <Message>{LIVE.waiting}</Message>;
    return (
      <StudentQuestion
        // A new question starts empty, with an id of its own.
        key={question.id}
        room={room}
        question={question}
        submitted={live.mine?.answer ?? null}
        isSending={submit.isPending}
        hasFailed={submit.isError}
        onSubmit={(id, answer) => submit.mutate({ id, liveQuestionId: question.id, answer })}
      />
    );
  };

  return (
    <LiveStage
      title={LIVE.title}
      exitHref={ROUTES.homework}
      status={
        room && question && !isEnded(room) ? (
          <strong className="shrink-0 text-lg">{LIVE.questionOf(question.position, room.count)}</strong>
        ) : null
      }
    >
      {body()}
    </LiveStage>
  );
}

interface QuestionProps {
  room: LiveRoom;
  question: NonNullable<LiveRoom["question"]>;
  submitted: LiveAnswerValue | null;
  isSending: boolean;
  hasFailed: boolean;
  onSubmit: (id: string, answer: LiveAnswerValue) => void;
}

function StudentQuestion({ room, question, submitted, isSending, hasFailed, onSubmit }: QuestionProps) {
  const [answerId] = useState(() => crypto.randomUUID());
  const [draft, setDraft] = useState<LiveAnswerValue | null>(null);
  const [item] = question.content.items;
  const revealed = question.state === "revealed";
  const canAnswer = question.state === "open" && room.status === "active" && submitted === null && !isSending;
  // After the reveal only what reached the server counts.
  const shown = submitted ?? (revealed ? null : draft);
  const isRight = submitted !== null && itemScore(item, submitted) === itemPoints(item);

  const footer = () => {
    if (revealed) {
      const text = submitted === null ? LIVE.notAnswered : isRight ? LIVE.correct : LIVE.incorrect;
      return (
        <p
          className={`flex items-center gap-2 rounded-2xl px-4 py-2 font-head text-2xl font-bold ${submitted === null ? "bg-stripe" : isRight ? "bg-good" : "bg-bad"}`}
        >
          {submitted !== null && (isRight ? <CheckCircle2 aria-hidden /> : <XCircle aria-hidden />)}
          {text}
        </p>
      );
    }
    if (submitted !== null) {
      return (
        <p className="flex items-center gap-2 rounded-2xl bg-[color:var(--pick)] px-4 py-2 text-xl font-bold">
          <CheckCircle2 aria-hidden />
          {LIVE.sent}
        </p>
      );
    }
    if (room.status === "paused") return <p className="text-xl font-bold">{LIVE.teacherPaused}</p>;
    if (question.state === "closed") return <p className="text-xl font-bold">{LIVE.closed}</p>;
    return (
      <>
        <button
          type="button"
          className="pill bg-primary px-10 text-xl"
          disabled={!canAnswer || !isItemAnswered(item, draft)}
          onClick={() => draft !== null && onSubmit(answerId, draft)}
        >
          <Send
            aria-hidden
            size={20}
          />
          {isSending ? LIVE.sending : LIVE.send}
        </button>
        {hasFailed && <span role="alert">{LIVE.sendFailed}</span>}
      </>
    );
  };

  return (
    <section className="panel mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 md:p-6">
      <div className="lg:[zoom:1.4]">
        <LiveQuestion
          content={question.content}
          number={question.position}
          answer={shown}
          revealed={revealed}
          onAnswer={canAnswer ? (a) => typeof a !== "string" && setDraft(a) : undefined}
        />
      </div>
      <div
        aria-live="polite"
        className="sticky bottom-0 flex min-h-14 flex-wrap items-center gap-3 border-t border-[color:var(--line)] bg-surface pt-3"
      >
        {footer()}
      </div>
    </section>
  );
}
