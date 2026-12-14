"use client";

import { CheckCircle2, Clock, Users, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import {
  LIVE_QUIZ_SECONDS,
  MOCK_STUDENT_ANSWER_INTERVAL_MS,
  PERCENT,
} from "@/constants/app";
import { L } from "@/constants/labels.vi";
import { LIVE_QUIZ, ROSTER } from "@/data/mock";

type Phase = "idle" | "open" | "closed" | "revealed";
const ONE_SECOND_MS = 1000;

/**
 * Teacher console state machine: idle -> open -> closed -> revealed -> next.
 * In the prototype, mock students answer on a timer; in production answers
 * arrive over a Supabase Realtime channel and are stored in attempts.
 */
export function QuizConsole() {
  const [qi, setQi] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(LIVE_QUIZ_SECONDS);
  const q = LIVE_QUIZ[qi];
  if (q.kind !== "choice") throw new Error("Live quiz supports choice questions");

  useEffect(() => {
    if (phase !== "open") return;
    const tick = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setPhase("closed");
          return 0;
        }
        return s - 1;
      });
    }, ONE_SECOND_MS);
    const mock = setInterval(() => {
      setAnswers((prev) => {
        const pending = ROSTER.filter((s) => prev[s.name] === undefined);
        if (pending.length === 0) return prev;
        const student = pending[Math.floor(Math.random() * pending.length)];
        const right = Math.random() < student.liveAnswerBias;
        const wrongChoices = q.choices
          .map((_, i) => i)
          .filter((i) => i !== q.correctIndex);
        const pick = right
          ? q.correctIndex
          : wrongChoices[Math.floor(Math.random() * wrongChoices.length)];
        return { ...prev, [student.name]: pick };
      });
    }, MOCK_STUDENT_ANSWER_INTERVAL_MS);
    return () => {
      clearInterval(tick);
      clearInterval(mock);
    };
  }, [phase, q]);

  function open() {
    setAnswers({});
    setSecondsLeft(LIVE_QUIZ_SECONDS);
    setPhase("open");
  }
  function next() {
    setQi((i) => (i + 1) % LIVE_QUIZ.length);
    setAnswers({});
    setPhase("idle");
  }

  const answeredCount = Object.keys(answers).length;
  const revealed = phase === "revealed";
  const showCounts = phase === "closed" || revealed;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-head text-3xl font-bold">{L.consoleTitle}</h1>
        <div className="flex flex-wrap gap-3 text-xl font-bold">
          <span className="sticker flex items-center gap-2 px-4 py-2">
            <Users aria-hidden />
            {L.consoleAnswered(answeredCount, ROSTER.length)}
          </span>
          <span className="sticker flex items-center gap-2 bg-accent px-4 py-2">
            <Clock aria-hidden />
            {L.consoleSeconds(secondsLeft)}
          </span>
        </div>
      </header>

      <section className="sticker p-6">
        <div className="text-lg font-bold opacity-70">
          {L.questionOf(qi + 1, LIVE_QUIZ.length)}
        </div>
        {phase === "idle" ? (
          <p className="py-10 text-center text-2xl font-bold">{L.consoleIdle}</p>
        ) : (
          <>
            <p
              lang="ja"
              className="whitespace-pre-line text-5xl font-bold leading-tight"
            >
              {q.prompt}
            </p>
            {q.hint && <p className="mt-2 text-2xl">{q.hint}</p>}
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {q.choices.map((c, i) => {
                const count = Object.values(answers).filter((a) => a === i).length;
                const share = answeredCount ? (count / answeredCount) * PERCENT : 0;
                const isRight = revealed && i === q.correctIndex;
                return (
                  <div
                    key={c}
                    className={`relative overflow-hidden rounded-[18px] border-[3px] border-ink p-4 ${isRight ? "bg-good" : "bg-surface"}`}
                  >
                    {showCounts && (
                      <div
                        className="absolute inset-y-0 left-0 bg-primary/50"
                        style={{ width: `${share}%` }}
                        aria-hidden
                      />
                    )}
                    <div className="relative flex items-center justify-between gap-3">
                      <span
                        lang="ja"
                        className="text-4xl font-bold"
                      >
                        {String.fromCharCode(65 + i)}. {c}
                      </span>
                      {showCounts && <span className="text-3xl font-bold">{count}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        {phase === "idle" && (
          <button
            type="button"
            className="pill bg-primary text-xl"
            onClick={open}
          >
            {L.consoleOpen}
          </button>
        )}
        {phase === "open" && (
          <button
            type="button"
            className="pill bg-accent text-xl"
            onClick={() => setPhase("closed")}
          >
            {L.consoleClose}
          </button>
        )}
        {phase === "closed" && (
          <button
            type="button"
            className="pill bg-primary text-xl"
            onClick={() => setPhase("revealed")}
          >
            {L.consoleReveal}
          </button>
        )}
        {revealed && (
          <button
            type="button"
            className="pill bg-primary text-xl"
            onClick={next}
          >
            {qi + 1 < LIVE_QUIZ.length ? L.consoleNext : L.consoleRestart}
          </button>
        )}
      </div>

      {revealed && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ROSTER.map((s) => {
            const a = answers[s.name];
            const status =
              a === undefined ? "none" : a === q.correctIndex ? "right" : "wrong";
            return (
              <div
                key={s.name}
                className={`sticker flex items-center justify-between gap-2 p-3 text-xl font-bold ${
                  status === "right" ? "bg-good" : status === "wrong" ? "bg-bad" : ""
                }`}
              >
                <span>{s.name}</span>
                <span className="flex items-center gap-1 text-base">
                  {status === "right" && <CheckCircle2 aria-hidden />}
                  {status === "wrong" && <XCircle aria-hidden />}
                  {status === "right"
                    ? L.consoleRight
                    : status === "wrong"
                      ? L.consoleWrong
                      : L.consoleNoAnswer}
                </span>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
