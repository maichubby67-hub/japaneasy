"use client";

import { Mascot } from "@/components/Mascot";
import { QuestionCard } from "@/components/QuestionCard";
import { LMS } from "@/constants/labels.vi";
import { isAnswered } from "@/domain/exams";
import type { GradeResult } from "@/domain/grading";
import type { WorkbookAnswers } from "@/domain/homework-exercises";
import type { Answer, PublicQuestion } from "@/domain/types";

interface Props {
  id: string;
  questions: PublicQuestion[];
  answers: WorkbookAnswers;
  result: GradeResult | null;
  submitting: boolean;
  problem: string | null;
  onAnswer: (questionId: string, answer: Answer) => void;
  onSubmit: () => void;
  /** Teacher preview only. */
  onRetake?: () => void;
}

/** The single questions of a homework, submitted together. */
export function SingleQuestions({
  id,
  questions,
  answers,
  result,
  submitting,
  problem,
  onAnswer,
  onSubmit,
  onRetake,
}: Props) {
  const answerOf = (questionId: string): Answer => {
    const answer = answers[questionId];
    return answer === undefined || Array.isArray(answer) ? null : answer;
  };
  const allAnswered = questions.every((q) => isAnswered(answerOf(q.id)));

  return (
    <section
      id={id}
      className="scroll-mt-24 space-y-5"
    >
      {result && (
        <div className="sticker pop flex flex-wrap items-center gap-4 p-5">
          <Mascot
            pose={result.score === result.maxScore ? "celebrate" : result.score > 0 ? "thumbsUp" : "comfort"}
            size={88}
          />
          <div className="font-head text-3xl font-bold">{LMS.score(result.score, result.maxScore)}</div>
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        {questions.map((q, i) => (
          <QuestionCard
            key={q.id}
            question={q}
            index={i}
            total={questions.length}
            answer={answerOf(q.id)}
            onAnswer={(a) => onAnswer(q.id, a)}
            result={result?.perQuestion.find((p) => p.id === q.id)}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {result ? (
          onRetake && (
            <button
              type="button"
              className="pill bg-accent"
              onClick={onRetake}
            >
              {LMS.tryAgain}
            </button>
          )
        ) : (
          <>
            <button
              type="button"
              className="pill bg-primary text-lg"
              disabled={!allAnswered || submitting}
              onClick={onSubmit}
            >
              {submitting ? LMS.submitting : LMS.submit}
            </button>
            {problem && <span role="alert">{problem}</span>}
          </>
        )}
      </div>
    </section>
  );
}
