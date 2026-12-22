import { notFound } from "next/navigation";
import { WorkbookPartRunner } from "@/components/exams/WorkbookPartRunner";
import { findPart, findWorkbook, WORKBOOKS } from "@/data/workbooks";

export function generateStaticParams() {
  return WORKBOOKS.flatMap((w) => w.parts.map((p) => ({ workbookId: w.id, partId: p.id })));
}

export const dynamicParams = false;

export default async function WorkbookPartPage({
  params,
}: {
  params: Promise<{ workbookId: string; partId: string }>;
}) {
  const { workbookId, partId } = await params;
  const workbook = findWorkbook(workbookId);
  const part = workbook && findPart(workbook, partId);
  if (!workbook || !part) notFound();
  return (
    <WorkbookPartRunner
      workbook={workbook}
      part={part}
    />
  );
}
