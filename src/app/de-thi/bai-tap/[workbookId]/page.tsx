import { notFound } from "next/navigation";
import { WorkbookOverview } from "@/components/exams/WorkbookOverview";
import { findWorkbook, WORKBOOKS } from "@/data/workbooks";

export function generateStaticParams() {
  return WORKBOOKS.map((w) => ({ workbookId: w.id }));
}

export const dynamicParams = false;

export default async function WorkbookPage({
  params,
}: {
  params: Promise<{ workbookId: string }>;
}) {
  const { workbookId } = await params;
  const workbook = findWorkbook(workbookId);
  if (!workbook) notFound();
  return <WorkbookOverview workbook={workbook} />;
}
