"use client";

import { useQuery } from "@tanstack/react-query";
import { notFound, useSearchParams } from "next/navigation";
import { FlashcardLesson } from "@/components/flashcards/FlashcardLesson";
import { ExamGate } from "@/components/exams/ExamGate";
import { WorkbookOverview } from "@/components/exams/WorkbookOverview";
import { WorkbookPartRunner } from "@/components/exams/WorkbookPartRunner";
import { Loading } from "@/components/lms/Loading";
import { FLASHCARD_PART } from "@/constants/app";
import { ID_PARAM, PART_PARAM } from "@/constants/routes";
import type { ExamResult } from "@/domain/exams";
import { workbookOutline } from "@/domain/workbook";
import { workbookQuery } from "@/lib/workbooks";

interface Props {
  workbookId: string;
  partId: string | null;
  username: string;
  results: ExamResult[];
}

function WorkbookContent({ workbookId, partId, username, results }: Props) {
  const { data: workbook } = useQuery(workbookQuery(workbookId));
  if (workbook === undefined) return <Loading />;
  if (!workbook) notFound();
  if (partId === FLASHCARD_PART && workbook.flashcards) {
    return (
      <FlashcardLesson
        workbook={workbook}
        flashcards={workbook.flashcards}
        studentId={username}
      />
    );
  }
  if (!partId) {
    return (
      <WorkbookOverview
        workbook={workbookOutline(workbook)}
        flashcards={workbook.flashcards}
        username={username}
        results={results}
      />
    );
  }
  const part = workbook.parts.find((p) => p.id === partId);
  if (!part) notFound();
  return (
    <WorkbookPartRunner
      key={`${workbook.id}/${part.id}:${username}`}
      workbook={workbook}
      part={part}
      username={username}
      results={results}
    />
  );
}

/** One lesson of homework, or one of its parts; both are named in the URL. */
export default function WorkbookPage() {
  const params = useSearchParams();
  const workbookId = params.get(ID_PARAM);
  if (!workbookId) notFound();
  return (
    <ExamGate>
      {(state) => (
        <WorkbookContent
          workbookId={workbookId}
          partId={params.get(PART_PARAM)}
          {...state}
        />
      )}
    </ExamGate>
  );
}
