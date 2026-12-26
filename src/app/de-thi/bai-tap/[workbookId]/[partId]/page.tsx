import { WorkbookPage } from "@/components/exams/WorkbookPage";
import { WORKBOOKS } from "@/data/workbooks";

/** Older address of the lesson parts that ship with the site. */
export function generateStaticParams() {
  return WORKBOOKS.flatMap((w) => w.parts.map((p) => ({ workbookId: w.id, partId: p.id })));
}

export const dynamicParams = false;

export default async function ShippedWorkbookPartPage({
  params,
}: {
  params: Promise<{ workbookId: string; partId: string }>;
}) {
  const { workbookId, partId } = await params;
  return (
    <WorkbookPage
      workbookId={workbookId}
      partId={partId}
    />
  );
}
