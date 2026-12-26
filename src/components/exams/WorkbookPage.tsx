"use client";

import { notFound } from "next/navigation";
import { usePracticeWorkbooks } from "@/lib/workbooks";
import { Loading } from "../lms/Loading";
import { WorkbookOverview } from "./WorkbookOverview";
import { WorkbookPartRunner } from "./WorkbookPartRunner";

/** A lesson, or one of its parts. Waits for uploaded parts, which may replace the shipped ones. */
export function WorkbookPage({ workbookId, partId }: { workbookId: string; partId?: string | null }) {
  const { workbooks, isLoading } = usePracticeWorkbooks();
  if (isLoading) return <Loading />;
  const workbook = workbooks.find((w) => w.id === workbookId);
  if (!workbook) notFound();
  if (!partId) return <WorkbookOverview workbook={workbook} />;
  const part = workbook.parts.find((p) => p.id === partId);
  if (!part) notFound();
  return (
    <WorkbookPartRunner
      workbook={workbook}
      part={part}
    />
  );
}
