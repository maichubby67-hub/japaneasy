"use client";

import { useState } from "react";
import { L } from "@/constants/labels.vi";
import { LIVE_QUIZ } from "@/data/mock";
import { correctAnswerText, isCorrect } from "@/domain/grading";
import type { Answer } from "@/domain/types";
import { Mascot } from "./Mascot";
import { QuestionCard } from "./QuestionCard";

type Phase = "waiting" | "open" | "answered" | "revealed" | "finished";

export function LiveQuizStudent() {
  const [qi, setQi] = useState(0);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [answer, setAnswer] = useState<Answer>(null);
  const q = LIVE_QUIZ[qi];
  const correct = isCorrect(q, answer);

  function next() {
    if (qi + 1 >= LIVE_QUIZ.length) return setPhase("finished");
    setQi(qi + 1);
    setAnswer(null);
    setPhase("waiting");
  }

  return (
    <div className="space-y-5">
      <h1 className="font-head text-3xl font-bold">{L.quizStudentTitle}</h1>
      <p className="sticker bg-stripe p-3 text-sm font-bold">{L.quizDemoNote}</p>

      {phase === "finished" ? (
        <div className="sticker flex items-center gap-4 p-6">
          <Mascot
            pose="celebrate"
            size={96}
          />
          <p className="font-head text-2xl font-bold">{L.quizDone}</p>
        </div>
      ) : phase === "waiting" ? (
        <div className="sticker flex flex-wrap items-center gap-4 p-6">
          <Mascot
            pose="peek"
            size={96}
          />
          <p className="text-xl font-bold">{L.quizWaiting}</p>
          <button
            type="button"
            className="pill bg-accent"
            onClick={() => setPhase("open")}
          >
            {L.quizDemoOpen}
          </button>
        </div>
      ) : (
        <>
          <QuestionCard
            question={q}
            index={qi}
            total={LIVE_QUIZ.length}
            answer={answer}
            onAnswer={(a) => {
              if (phase !== "open") return;
              setAnswer(a);
              setPhase("answered");
            }}
            result={
              phase === "revealed"
                ? { correct, correctAnswer: correctAnswerText(q) }
                : undefined
            }
          />
          {phase === "answered" && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-bold">{L.quizAnswered}</p>
              <button
                type="button"
                className="pill bg-accent"
                onClick={() => setPhase("revealed")}
              >
                {L.quizDemoReveal}
              </button>
            </div>
          )}
          {phase === "revealed" && (
            <div className="flex items-center gap-4">
              <Mascot
                pose={correct ? "thumbsUp" : "comfort"}
                size={80}
                className="pop"
              />
              <button
                type="button"
                className="pill bg-primary"
                onClick={next}
              >
                {L.quizNext}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
