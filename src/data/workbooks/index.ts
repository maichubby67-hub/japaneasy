// Lesson homework, kept exactly as in the textbooks (owner's decision for this
// private site). Source files come from the teacher's JSON via
// scripts/import-workbook.mjs, then readings and instructions are checked by hand.
import { WorkbookSchema, type Workbook, type WorkbookPart } from "@/domain/workbook";
import bai2 from "./bai-2.json";
import bai26 from "./bai-26.json";
import bai27 from "./bai-27.json";
import bai28 from "./bai-28.json";

/** All workbooks, sorted by lesson. Add a new lesson file here. */
export const WORKBOOKS: readonly Workbook[] = [bai2, bai26, bai27, bai28]
  .map((w) => WorkbookSchema.parse(w))
  .sort((a, b) => a.lesson - b.lesson);

export function findWorkbook(id: string): Workbook | undefined {
  return WORKBOOKS.find((w) => w.id === id);
}

export function findPart(workbook: Workbook, partId: string): WorkbookPart | undefined {
  return workbook.parts.find((p) => p.id === partId);
}
