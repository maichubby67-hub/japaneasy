"use client";

import { useState } from "react";
import { EXAM } from "@/constants/labels.vi";
import { buildExamResult, isAnswered, type Exam, type ExamResult } from "@/domain/exams";
import { toPublicQuestion } from "@/domain/questions";
import type { Answer } from "@/domain/types";
import { saveResult } from "@/lib/exam-store";
import { QuestionCard } from "../QuestionCard";
import { ExamGate } from "./ExamGate";
import { ExamResultView } from "./ExamResultView";

function Runner({ exam, username }: { exam: Exam; username: string }) {
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [result, setResult] = useState<ExamResult | null>(null);

  const answered = exam.questions.filter((q) => isAnswered(answers[q.id])).length;
  const total = exam.questions.length;
  const allAnswered = answered === total;

  function submit() {
    const r = buildExamResult(exam, username, answers);
    saveResult(r);
    setResult(r);
    window.scrollTo({ top: 0 });
  }

  function retake() {
    setAnswers({});
    setResult(null);
    window.scrollTo({ top: 0 });
  }

  if (result) {
    return (
      <ExamResultView
        exam={exam}
        result={result}
        onRetake={retake}
      />
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="font-head text-fluid-h1 font-bold">{exam.title}</h1>
      <div className="grid gap-4 xl:grid-cols-2">
        {exam.questions.map((q, i) => (
          <QuestionCard
            key={q.id}
            question={toPublicQuestion(q)}
            index={i}
            total={total}
            answer={answers[q.id] ?? null}
            onAnswer={(a) => setAnswers((prev) => ({ ...prev, [q.id]: a }))}
          />
        ))}
      </div>
      {/* Room on the left for the palette button, which floats in that corner. */}
      <div className="sticker sticky bottom-2 flex flex-wrap items-center gap-3 py-3 pr-3 pl-14">
        <button
          type="button"
          className="pill bg-primary text-lg"
          disabled={!allAnswered}
          onClick={submit}
        >
          {EXAM.submit}
        </button>
        <span className="font-bold">{EXAM.answeredCount(answered, total)}</span>
        {!allAnswered && <span className="text-sm">{EXAM.submitNeedAll}</span>}
      </div>
    </div>
  );
}

export function ExamRunner({ exam }: { exam: Exam }) {
  return (
    <ExamGate>
      {({ username }) => (
        <Runner
          key={`${exam.id}:${username}`}
          exam={exam}
          username={username}
        />
      )}
    </ExamGate>
  );
}
