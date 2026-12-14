"use client";

import { useState } from "react";
import { L } from "@/constants/labels.vi";
import { HOMEWORKS, QUESTIONS } from "@/data/mock";
import { gradeSubmission, type GradeResult } from "@/domain/grading";
import type { Answer } from "@/domain/types";
import { Mascot } from "./Mascot";
import { QuestionCard } from "./QuestionCard";

interface Props {
  homeworkId: string;
  onSubmitted: (homeworkId: string, result: GradeResult) => void;
  onPick: (id: string) => void;
  onHome: () => void;
}

export function HomeworkView({ homeworkId, onSubmitted, onPick, onHome }: Props) {
  const homework = HOMEWORKS.find((h) => h.id === homeworkId) ?? HOMEWORKS[0];
  const questions = homework.questionIds.map(
    (id) => QUESTIONS.find((q) => q.id === id)!,
  );
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [result, setResult] = useState<GradeResult | null>(null);

  const allAnswered = questions.every((q) => {
    const a = answers[q.id];
    return a !== undefined && a !== null && a !== "";
  });

  function submit() {
    // Prototype grades in the browser; the real app grades in a Server Action
    // so correct answers never reach the client before submission.
    const r = gradeSubmission(questions, answers);
    setResult(r);
    onSubmitted(homework.id, r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function retry() {
    setAnswers({});
    setResult(null);
  }

  const perfect = result && result.score === result.maxScore;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {HOMEWORKS.map((h) => (
          <button
            key={h.id}
            type="button"
            aria-pressed={h.id === homework.id}
            className={`pill text-sm ${h.id === homework.id ? "bg-primary" : "bg-surface"}`}
            onClick={() => {
              retry();
              onPick(h.id);
            }}
          >
            {h.title.split(":")[0]}
          </button>
        ))}
      </div>

      <header className="sticker flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-sm font-bold opacity-70">{L.homeworkTitle}</p>
          <h1 className="font-head text-3xl font-bold leading-tight">{homework.title}</h1>
          <p className="mt-1 font-bold">{L.deadlineDue(homework.dueDate)}</p>
        </div>
        {result && (
          <div className="pop flex items-center gap-3">
            <Mascot
              pose={perfect ? "celebrate" : result.score > 0 ? "thumbsUp" : "comfort"}
              size={88}
            />
            <div>
              <div className="text-sm font-bold">{L.scoreTitle}</div>
              <div className="font-head text-4xl font-bold">
                {L.score(result.score, result.maxScore)}
              </div>
            </div>
          </div>
        )}
      </header>

      {result && <p className="sticker bg-accent p-3 font-bold">{L.submittedNote}</p>}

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
            <button
              type="button"
              className="pill bg-primary"
              onClick={retry}
            >
              {L.retry}
            </button>
            <button
              type="button"
              className="pill bg-surface"
              onClick={onHome}
            >
              {L.backHome}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="pill bg-primary text-lg"
              disabled={!allAnswered}
              onClick={submit}
            >
              {L.submit}
            </button>
            {!allAnswered && <span className="text-sm">{L.submitNeedAll}</span>}
          </>
        )}
      </div>
    </div>
  );
}
