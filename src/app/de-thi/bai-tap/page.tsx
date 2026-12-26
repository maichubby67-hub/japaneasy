"use client";

import { WorkbookPage } from "@/components/exams/WorkbookPage";
import { useOptionalLessonParam, useOptionalPartParam } from "@/lib/use-id-param";

/** Any lesson, shipped or uploaded: /de-thi/bai-tap?bai=28&phan=rb */
export default function LessonWorkbookPage() {
  const lesson = useOptionalLessonParam();
  const partId = useOptionalPartParam();
  return (
    <WorkbookPage
      workbookId={`bai-${lesson}`}
      partId={partId}
    />
  );
}
