"use client";

import { Pause, RotateCcw, Square, Users, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { LIVE } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { choiceTally, isEnded, keyAnswer, nextStep, toPublicContent } from "@/domain/live-class";
import { useLiveClass, useTeacherLive } from "@/lib/live-class";
import { ClassPanel } from "./ClassPanel";
import { LiveQuestion } from "./LiveQuestion";
import { LiveStage } from "./LiveStage";

const STRIP_TONE = {
  pending: "bg-surface",
  open: "bg-[color:var(--pick)]",
  closed: "bg-stripe",
  revealed: "bg-stripe",
} as const;

/** The teacher's control screen: the question, who has answered, and one main button. */
export function LiveControl({ sessionId }: { sessionId: string }) {
  const { data: info } = useLiveClass(sessionId);
  const { state, control, isListening } = useTeacherLive(sessionId);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [isEnding, setIsEnding] = useState(false);
  const live = state.data;
  const stripRef = useRef<HTMLOListElement>(null);
  const currentId = live?.room.question?.id;
  // A long class does not fit in the strip: keep the current number in view.
  useEffect(() => {
    stripRef.current
      ?.querySelector('[aria-current="step"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [currentId]);
  if (!info || !live) return <Loading />;

  const { room, questions, connected, answers } = live;
  const title = info.planned
    ? LIVE.planned(info.level, info.planned.lesson, info.planned.sessionNo)
    : LIVE.className(info.level);

  if (isEnded(room)) {
    return (
      <LiveStage
        title={title}
        exitHref={ROUTES.teacher}
      >
        <section className="panel m-auto space-y-5 p-8 text-center">
          <h2 className="font-head text-3xl font-bold">{LIVE.ended}</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {/* Only a class held in a session of the calendar has a place in the progress tab. */}
            {info.planned && (
              <Link
                href={ROUTES.teacherProgress}
                className="pill bg-primary text-lg"
              >
                {LIVE.toProgress}
              </Link>
            )}
            <Link
              href={ROUTES.teacher}
              className="pill bg-surface text-lg"
            >
              {LIVE.toPortal}
            </Link>
          </div>
        </section>
      </LiveStage>
    );
  }

  const step = nextStep(live, pickedId);
  // The revealed answer stays on screen until the teacher moves on; a question picked by hand shows right away.
  const isPicked = step.action === "open" && step.questionId === pickedId;
  const shownId = isPicked || !room.question ? step.questionId : room.question.id;
  const position = questions.findIndex((q) => q.id === shownId);
  const shown = questions.at(position);
  const content = shown && info.contents.get(shown.id);
  const isCurrent = shown?.id === room.question?.id;
  const revealed = shown?.state === "revealed";
  const shownAnswers = isCurrent ? answers : [];
  const isTallied = shown?.state === "closed" || revealed;
  const nextNumber = questions.findIndex((q) => q.id === step.questionId) + 1;
  const canEnd = step.action !== "end";

  function run(next: Parameters<typeof control.mutate>[0]) {
    setIsEnding(false);
    control.mutate(next, { onSuccess: () => setPickedId(null) });
  }

  return (
    <LiveStage
      title={title}
      exitHref={ROUTES.teacher}
      fitScreen
      status={
        <span className="flex shrink-0 items-center gap-2 text-lg">
          {!isListening && (
            <WifiOff
              aria-label={LIVE.reconnecting}
              size={20}
            />
          )}
          <Users
            aria-hidden
            size={20}
          />
          {LIVE.online(info.students.filter((s) => connected.includes(s.id)).length, info.students.length)}
        </span>
      }
    >
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,24%)] lg:grid-rows-1">
        <section className="panel flex min-h-0 flex-col gap-3 p-4 md:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-auto font-head text-2xl font-bold">
              {room.status === "paused" ? LIVE.paused : LIVE.questionOf(position + 1, questions.length)}
            </h2>
            <ol
              ref={stripRef}
              aria-label={LIVE.questionStrip}
              className="flex max-w-full gap-1.5 overflow-x-auto p-1"
            >
              {questions.map((q, i) => (
                <li key={q.id}>
                  <button
                    type="button"
                    aria-label={LIVE.jumpTo(i + 1)}
                    aria-current={q.id === shownId ? "step" : undefined}
                    disabled={q.state !== "pending" || room.status === "paused"}
                    className={`grid size-9 place-items-center rounded-full border-[1.5px] font-bold disabled:text-muted ${STRIP_TONE[q.state]} ${q.id === shownId ? "border-[color:var(--pick-line)] ring-2 ring-[color:var(--pick-line)]" : "border-[color:var(--line-strong)]"}`}
                    onClick={() => setPickedId(q.id)}
                  >
                    {i + 1}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto lg:[zoom:1.35] 2xl:[zoom:2.1]">
            {content && (
              <LiveQuestion
                key={shownId}
                content={revealed ? content : toPublicContent(content)}
                number={position + 1}
                answer={revealed ? keyAnswer(content.items[0]) : undefined}
                revealed={revealed}
                tally={isTallied ? choiceTally(content.items[0], shownAnswers) : null}
              />
            )}
          </div>
          <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-[color:var(--line)] bg-surface pt-3">
            {isEnding ? (
              <>
                <button
                  type="button"
                  className="pill bg-primary px-8 text-xl"
                  onClick={() => run({ action: "end" })}
                >
                  {LIVE.confirmEnd}
                </button>
                <button
                  type="button"
                  className="pill bg-surface"
                  onClick={() => setIsEnding(false)}
                >
                  {LIVE.keepGoing}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="pill bg-primary px-8 text-xl 2xl:text-3xl"
                  disabled={control.isPending}
                  onClick={() => run(step)}
                >
                  {step.action === "open" ? LIVE.steps.open(nextNumber) : LIVE.steps[step.action]}
                </button>
                {shown?.state === "closed" && isCurrent && (
                  <button
                    type="button"
                    className="pill bg-surface"
                    disabled={control.isPending}
                    onClick={() => run({ action: "open", questionId: shown.id })}
                  >
                    <RotateCcw
                      aria-hidden
                      size={18}
                    />
                    {LIVE.reopen}
                  </button>
                )}
                {shown?.state === "open" && room.status === "active" && (
                  <button
                    type="button"
                    className="pill bg-surface"
                    disabled={control.isPending}
                    onClick={() => run({ action: "pause" })}
                  >
                    <Pause
                      aria-hidden
                      size={18}
                    />
                    {LIVE.pause}
                  </button>
                )}
                {canEnd && (
                  <button
                    type="button"
                    className="pill ml-auto bg-surface"
                    onClick={() => setIsEnding(true)}
                  >
                    <Square
                      aria-hidden
                      size={16}
                    />
                    {LIVE.end}
                  </button>
                )}
              </>
            )}
            {control.isError && <span role="alert">{LIVE.actionFailed}</span>}
          </div>
        </section>
        <ClassPanel
          students={info.students}
          connected={connected}
          answers={shownAnswers}
          revealed={revealed}
        />
      </div>
    </LiveStage>
  );
}
