"use client";

import { useEffect, useState } from "react";
import { EXAM } from "@/constants/labels.vi";
import type { ExamResult } from "@/domain/exams";
import {
  buildPartResult,
  isItemAnswered,
  partItems,
  partResultId,
  type Workbook,
  type WorkbookAnswer,
  type WorkbookPart,
} from "@/domain/workbook";
import { clearDraft, loadDraft, saveDraft, saveResult } from "@/lib/exam-store";
import { ExamGate } from "./ExamGate";
import { WorkbookPartResult } from "./WorkbookPartResult";
import { WorkbookGroupView } from "./WorkbookGroupView";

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

  const items = partItems(part);
  const answered = items.filter((item) => isItemAnswered(item, answers[item.id])).length;
  const total = items.length;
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

  const numberOf = new Map(items.map((item, i) => [item.id, i + 1]));
  return (
    <div className="space-y-5">
      <header>
        <p className="font-bold opacity-80">{workbook.title}</p>
        <h1 className="font-head text-fluid-h1 font-bold">
          {part.title}
        </h1>
        <p className="mt-1 text-sm">{EXAM.draftSaved}</p>
      </header>
      {part.groups.map((group) => (
        <WorkbookGroupView
          key={group.id}
          group={group}
          numberOf={numberOf}
          answers={answers}
          onAnswer={(id, a) => setAnswers((prev) => ({ ...prev, [id]: a }))}
        />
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
