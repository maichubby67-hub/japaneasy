"use client";

import { useEffect, useState } from "react";
import { EXAM } from "@/constants/labels.vi";
import type { ExamResult } from "@/domain/exams";
import {
  buildPartResult,
  isWorkbookAnswered,
  partQuestions,
  partResultId,
  type Workbook,
  type WorkbookAnswer,
  type WorkbookPart,
} from "@/domain/workbook";
import { clearDraft, loadDraft, saveDraft, saveResult } from "@/lib/exam-store";
import { ExamGate } from "./ExamGate";
import { JaText } from "./JaText";
import { WorkbookPartResult } from "./WorkbookPartResult";
import { WorkbookQuestionCard } from "./WorkbookQuestionCard";

interface Props {
  workbook: Workbook;
  part: WorkbookPart;
}

function Runner({ workbook, part, username }: Props & { username: string }) {
  const resultId = partResultId(workbook, part);
  // Rendered only in the browser (behind ExamGate), so localStorage is available.
  const [answers, setAnswers] = useState<Record<string, WorkbookAnswer>>(() =>
    loadDraft(username, resultId),
  );
  const [result, setResult] = useState<ExamResult | null>(null);

  useEffect(() => {
    if (!result) saveDraft(username, resultId, answers);
  }, [answers, result, username, resultId]);

  const questions = partQuestions(part);
  const answered = questions.filter((q) => isWorkbookAnswered(q, answers[q.id])).length;
  const total = questions.length;
  const allAnswered = answered === total;

  function submit() {
    const r = buildPartResult(workbook, part, username, answers);
    saveResult(r);
    clearDraft(username, resultId);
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
      <WorkbookPartResult
        workbook={workbook}
        part={part}
        result={result}
        onRetake={retake}
      />
    );
  }

  const numberOf = new Map(questions.map((q, i) => [q.id, i + 1]));
  return (
    <div className="space-y-5">
      <header>
        <p className="font-bold opacity-80">{workbook.title}</p>
        <h1 className="font-head text-fluid-h1 font-bold">
          <span lang="ja">{part.title}</span>
        </h1>
        {part.source && <p className="text-sm opacity-80">{part.source}</p>}
        <p className="mt-1 text-sm">{EXAM.draftSaved}</p>
      </header>
      {part.groups.map((group) => (
        <section
          key={group.id}
          className="space-y-3"
        >
          {group.instruction && (
            <p className="rounded-2xl border-[3px] border-ink bg-accent px-4 py-2 text-lg leading-loose font-bold">
              <JaText text={group.instruction} />
            </p>
          )}
          {group.questions.map((q) => (
            <WorkbookQuestionCard
              key={q.id}
              question={q}
              number={numberOf.get(q.id) ?? 0}
              answer={answers[q.id]}
              onAnswer={(a) => setAnswers((prev) => ({ ...prev, [q.id]: a }))}
            />
          ))}
        </section>
      ))}
      <div className="sticker sticky bottom-2 flex flex-wrap items-center gap-3 p-3">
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

export function WorkbookPartRunner({ workbook, part }: Props) {
  return (
    <ExamGate>
      {({ username }) => (
        <Runner
          key={`${workbook.id}/${part.id}:${username}`}
          workbook={workbook}
          part={part}
          username={username}
        />
      )}
    </ExamGate>
  );
}
