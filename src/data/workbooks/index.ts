// Lesson homework, kept exactly as in the textbooks (owner's decision for this
// private site). Source files come from the teacher's JSON via
// scripts/import-workbook.mjs, then readings and instructions are checked by hand.
import { WorkbookSchema, type Workbook, type WorkbookPart } from "@/domain/workbook";
import bai26 from "./bai-26.json";
import bai27 from "./bai-27.json";

/** All workbooks in display order. Add a new lesson file here. */
export const WORKBOOKS: readonly Workbook[] = [bai26, bai27].map((w) => WorkbookSchema.parse(w));

export function findWorkbook(id: string): Workbook | undefined {
  return WORKBOOKS.find((w) => w.id === id);
}

export function findPart(workbook: Workbook, partId: string): WorkbookPart | undefined {
  return workbook.parts.find((p) => p.id === partId);
}
