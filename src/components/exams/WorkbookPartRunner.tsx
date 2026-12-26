"use client";

import { useEffect, useState } from "react";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { latestResult, type ExamResult } from "@/domain/exams";
import {
  buildGroupResult,
  groupResultId,
  partItems,
  partProgress,
  partResultId,
  percentScore,
  type Workbook,
  type WorkbookAnswer,
  type WorkbookPart,
} from "@/domain/workbook";
import { clearDraft, loadDraft, saveDraft, saveResult } from "@/lib/exam-store";
import { ExamGate } from "./ExamGate";
import { ExerciseAside } from "./ExerciseAside";
import { WorkbookGroupView } from "./WorkbookGroupView";

interface Props {
  workbook: Workbook;
  part: WorkbookPart;
}

function Runner({
  workbook,
  part,
  username,
  results,
}: Props & { username: string; results: ExamResult[] }) {
  const draftId = partResultId(workbook, part);
  // Rendered only in the browser (behind ExamGate), so localStorage is available.
  const [answers, setAnswers] = useState<Record<string, WorkbookAnswer>>(() =>
    loadDraft(username, draftId),
  );
  /** Exercises the student reopened with "Làm lại bài này". */
  const [retaking, setRetaking] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (Object.keys(answers).length) saveDraft(username, draftId, answers);
    else clearDraft(username, draftId);
  }, [answers, username, draftId]);

  const latestOf = (id: string) => latestResult(results, username, id);
  const progress = partProgress(workbook, part, latestOf);
  const numberOf = new Map(partItems(part).map((item, i) => [item.id, i + 1]));

  function submit(groupIndex: number) {
    const group = part.groups[groupIndex];
    saveResult(buildGroupResult(workbook, part, group, username, answers));
    const ids = new Set(group.items.map((i) => i.id));
    setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !ids.has(id))));
    setRetaking((prev) => new Set([...prev].filter((g) => g !== group.id)));
  }

  function retake(groupId: string) {
    setRetaking((prev) => new Set(prev).add(groupId));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
      <ExerciseAside
        backHref={ROUTES.workbook(workbook.lesson)}
        backLabel={EXAM.backToWorkbook}
        eyebrow={workbook.title}
        title={part.title}
        submitted={progress.submitted}
        score={
          progress.submitted > 0
            ? EXAM.partProgressScore(percentScore(progress.score, progress.maxScore))
            : null
        }
        exercises={part.groups.map((group) => {
          const last = latestOf(groupResultId(workbook, part, group));
          return {
            id: group.id,
            title: group.title,
            percent: last ? percentScore(last.score, last.maxScore) : null,
          };
        })}
        note={EXAM.draftSaved}
      />

      <div className="min-w-0 space-y-5">
        {part.groups.map((group, gi) => {
          const last = latestOf(groupResultId(workbook, part, group));
          const locked = last !== undefined && !retaking.has(group.id);
          return (
            <WorkbookGroupView
              key={group.id}
              group={group}
              numberOf={numberOf}
              answers={locked && last ? last.answers : answers}
              locked={locked}
              onAnswer={(id, a) => setAnswers((prev) => ({ ...prev, [id]: a }))}
              onSubmit={() => submit(gi)}
              onRetake={() => retake(group.id)}
            />
          );
        })}
      </div>
    </div>
  );
}

export function WorkbookPartRunner({ workbook, part }: Props) {
  return (
    <ExamGate>
      {({ username, results }) => (
        <Runner
          key={`${workbook.id}/${part.id}:${username}`}
          workbook={workbook}
          part={part}
          username={username}
          results={results}
        />
      )}
    </ExamGate>
  );
}
