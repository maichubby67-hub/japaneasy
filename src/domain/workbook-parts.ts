// Homework uploaded by the teacher, kept one row per lesson part, on top of
// the lessons that ship with the site (src/data/workbooks).
import { z } from "zod";
import { WorkbookPartSchema, type Workbook, type WorkbookPart } from "./workbook";

export const UploadedPartSchema = z.object({
  lesson: z.number().int().positive(),
  part_id: z.string(),
  position: z.number().int(),
  content: WorkbookPartSchema,
});
export type UploadedPart = z.infer<typeof UploadedPartSchema>;

/** "Renshuu B (練習B)" and "renshuu b" name the same part. */
const titleKey = (title: string) =>
  title.replace(/[(（][^)）]*[)）]/gu, "").replace(/\s+/gu, " ").trim().toLowerCase();

/**
 * Give the parts of an uploaded file the ids the lesson already uses for the
 * same titles, so a part uploaded again replaces the old one.
 */
export function alignPartIds(existing: Workbook | undefined, parts: readonly WorkbookPart[]): WorkbookPart[] {
  const ownIds = new Set(parts.map((p) => p.id));
  return parts.map((part) => {
    const same = existing?.parts.find((p) => titleKey(p.title) === titleKey(part.title));
    return same && !ownIds.has(same.id) ? { ...part, id: same.id } : part;
  });
}

/** Uploaded parts replace shipped parts with the same id; new ones follow in upload order. */
export function mergeWorkbooks(shipped: readonly Workbook[], uploaded: readonly UploadedPart[]): Workbook[] {
  const books = new Map(shipped.map((w) => [w.lesson, w]));
  for (const { lesson, content } of uploaded.toSorted((a, b) => a.position - b.position)) {
    const book = books.get(lesson) ?? { id: `bai-${lesson}`, lesson, title: `Bài ${lesson}`, parts: [] };
    const known = book.parts.some((p) => p.id === content.id);
    books.set(lesson, {
      ...book,
      parts: known ? book.parts.map((p) => (p.id === content.id ? content : p)) : [...book.parts, content],
    });
  }
  return [...books.values()].sort((a, b) => a.lesson - b.lesson);
}
