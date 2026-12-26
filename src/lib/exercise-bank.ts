import { SINGLE_QUESTION_SOURCES } from "@/constants/app";
import { ROUTES } from "@/constants/routes";
import type { Workbook } from "@/domain/workbook";
import { getSupabase } from "@/lib/supabase/client";

export interface BankLesson {
  lesson: number;
  /** Lesson homework, by part ("Renshuu B"). */
  parts: { id: string; title: string; href: string; exercises: { id: string; title: string; questions: number }[] }[];
  /** Questions picked one by one in the homework form (seeded, from PDFs or typed in). */
  singleQuestions: number;
}

/** Workbooks and single questions together, in lesson order. */
export function groupBank(workbooks: readonly Workbook[], questionLessons: readonly number[]): BankLesson[] {
  const lessons = new Set([...workbooks.map((w) => w.lesson), ...questionLessons]);
  return [...lessons]
    .sort((a, b) => a - b)
    .map((lesson) => ({
      lesson,
      parts: workbooks
        .filter((w) => w.lesson === lesson)
        .flatMap((w) =>
          w.parts.map((p) => ({
            id: `${w.id}/${p.id}`,
            title: p.title,
            href: ROUTES.workbookPart(w.id, p.id),
            exercises: p.groups.map((g) => ({ id: g.id, title: g.title, questions: g.items.length })),
          })),
        ),
      singleQuestions: questionLessons.filter((n) => n === lesson).length,
    }));
}

export async function loadExerciseBank(): Promise<BankLesson[]> {
  const [{ WORKBOOKS }, { data: questions }] = await Promise.all([
    import("@/data/workbooks"),
    getSupabase().from("questions").select("lesson").in("source", SINGLE_QUESTION_SOURCES).throwOnError(),
  ]);
  return groupBank(WORKBOOKS, questions.map((q) => q.lesson));
}
