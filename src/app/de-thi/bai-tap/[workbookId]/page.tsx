import { WorkbookPage } from "@/components/exams/WorkbookPage";
import { WORKBOOKS } from "@/data/workbooks";

/** Older address of the lessons that ship with the site. */
export function generateStaticParams() {
  return WORKBOOKS.map((w) => ({ workbookId: w.id }));
}

export const dynamicParams = false;

export default async function ShippedWorkbookPage({ params }: { params: Promise<{ workbookId: string }> }) {
  const { workbookId } = await params;
  return <WorkbookPage workbookId={workbookId} />;
}
