"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { L } from "@/constants/labels.vi";
import type { Answer, PublicQuestion } from "@/domain/types";

interface Props {
  question: PublicQuestion;
  index: number;
  total: number;
  answer: Answer;
  onAnswer: (a: Answer) => void;
  result?: { correct: boolean; correctAnswer: string };
  big?: boolean;
}

export function QuestionCard({
  question,
  index,
  total,
  answer,
  onAnswer,
  result,
  big = false,
}: Props) {
  const locked = result !== undefined;
  return (
    <div className="sticker relative p-5">
      <div className="mb-1 text-sm font-bold opacity-70">
        {L.questionOf(index + 1, total)}
      </div>
      {question.passage && (
        <p
          lang="ja"
          className="mb-3 whitespace-pre-line rounded-2xl border-[3px] border-ink bg-bg p-3 text-lg"
        >
          {question.passage}
        </p>
      )}
      <p
        lang="ja"
        className={`whitespace-pre-line font-bold ${big ? "text-4xl" : "text-2xl"}`}
      >
        {question.prompt}
      </p>
      {question.hint && <p className="mt-1 opacity-80">{question.hint}</p>}

      {question.kind === "choice" ? (
        <div className={`mt-4 grid gap-3 ${big ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
          {question.choices.map((c, i) => {
            const picked = answer === i;
            const isRight = locked && i === question.choices.indexOf(result.correctAnswer);
            const bg = isRight
              ? "bg-good"
              : locked && picked
                ? "bg-bad"
                : picked
                  ? "bg-primary"
                  : "";
            return (
              <button
                key={c}
                type="button"
                lang="ja"
                disabled={locked}
                aria-pressed={picked}
                onClick={() => onAnswer(i)}
                className={`choice ${bg} ${big ? "text-3xl" : "text-xl"}`}
              >
                {String.fromCharCode(65 + i)}. {c}
              </button>
            );
          })}
        </div>
      ) : (
        <input
          type="text"
          lang="ja"
          disabled={locked}
          value={typeof answer === "string" ? answer : ""}
          placeholder={L.fillPlaceholder}
          aria-label={L.fillPlaceholder}
          onChange={(e) => onAnswer(e.target.value)}
          className={`mt-4 w-full rounded-2xl border-[3px] border-ink bg-surface px-4 py-3 text-xl ${
            locked ? (result.correct ? "bg-good" : "bg-bad") : ""
          }`}
        />
      )}

      {result && (
        <div className="pop mt-4 flex flex-wrap items-center gap-2 font-bold">
          {result.correct ? (
            <>
              <CheckCircle2 aria-hidden />
              {L.correct}
            </>
          ) : (
            <>
              <XCircle aria-hidden />
              {L.wrong} · {L.correctAnswer}
              <span lang="ja">{result.correctAnswer}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
