// Lesson homework, kept exactly as in the textbooks (owner's decision for this
// private site). Source files come from the teacher's JSON via
// scripts/import-workbook.mjs, then readings and instructions are checked by hand.
import { WorkbookSchema, type Workbook } from "@/domain/workbook";
import bai2 from "./bai-2.json";
import bai26 from "./bai-26.json";
import bai27 from "./bai-27.json";

/** Lessons that ship with the site. New ones are uploaded by the teacher instead (src/lib/workbooks.ts). */
export const WORKBOOKS: readonly Workbook[] = [bai2, bai26, bai27]
  .map((w) => WorkbookSchema.parse(w))
  .sort((a, b) => a.lesson - b.lesson);
