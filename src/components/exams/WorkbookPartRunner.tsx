"use client";

import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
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
import { ProgressBar } from "./ProgressBar";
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
      <aside className="panel space-y-4 self-start p-4 lg:sticky lg:top-4">
        <Link
          href={ROUTES.workbook(workbook.id)}
          className="flex items-center gap-1 text-sm text-muted"
        >
          <ArrowLeft
            aria-hidden
            size={16}
          />
          {EXAM.backToWorkbook}
        </Link>
        <div>
          <p className="text-sm text-muted">{workbook.title}</p>
          <h1 className="font-head text-fluid-h2">{part.title}</h1>
        </div>
        <div className="space-y-1">
          <ProgressBar
            value={progress.submitted}
            total={progress.total}
          />
          <p className="text-sm">{EXAM.exercisesDone(progress.submitted, progress.total)}</p>
          {progress.submitted > 0 && (
            <p className="text-sm font-bold text-sage">
              {EXAM.partProgressScore(percentScore(progress.score, progress.maxScore))}
            </p>
          )}
        </div>
        <nav
          aria-label={EXAM.exerciseList}
          className="hidden lg:block"
        >
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {part.groups.map((group) => {
              const last = latestOf(groupResultId(workbook, part, group));
              return (
                <li key={group.id}>
                  <a
                    href={`#${group.id}`}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-[color:var(--petal)]"
                  >
                    {last ? (
                      <CheckCircle2
                        aria-hidden
                        size={16}
                        className="shrink-0 text-sage"
                      />
                    ) : (
                      <Circle
                        aria-hidden
                        size={16}
                        className="shrink-0 text-muted"
                      />
                    )}
                    <span className="min-w-0 flex-1 truncate">{group.title}</span>
                    {last && (
                      <span className="shrink-0 text-muted">
                        {percentScore(last.score, last.maxScore)}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        <p className="hidden text-xs text-muted lg:block">{EXAM.draftSaved}</p>
      </aside>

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
