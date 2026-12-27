import { SINGLE_QUESTION_SOURCES } from "@/constants/app";
import { ROUTES } from "@/constants/routes";
import { workbookQuestion, type WorkbookQuestion } from "@/domain/homework-exercises";
import { groupResultId, WorkbookItemSchema, type Workbook, type WorkbookOutline } from "@/domain/workbook";
import { exerciseRows, workbookQuestionRows } from "@/lib/exercises";
import { getSupabase } from "@/lib/supabase/client";
import { loadWorkbookOutlines, loadWorkbooks } from "@/lib/workbooks";

export interface BankLesson {
  lesson: number;
  /** Lesson homework, by part ("Renshuu B"). Ids are the source_ref of exercises, "bai-26/rb/26-RB1". */
  parts: { id: string; title: string; href: string; exercises: { id: string; title: string; questions: number }[] }[];
  /** Questions picked one by one in the homework form (seeded, from PDFs or typed in). */
  singleQuestions: number;
}

/** Workbooks and single questions together, in lesson order. */
export function groupBank(workbooks: readonly WorkbookOutline[], questionLessons: readonly number[]): BankLesson[] {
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
            exercises: p.groups.map((g) => ({ id: groupResultId(w, p, g), title: g.title, questions: g.questions })),
          })),
        ),
      singleQuestions: questionLessons.filter((n) => n === lesson).length,
    }));
}

export async function loadExerciseBank(): Promise<BankLesson[]> {
  const [outlines, { data: questions }] = await Promise.all([
    loadWorkbookOutlines(),
    getSupabase().from("questions").select("lesson").in("source", SINGLE_QUESTION_SOURCES).throwOnError(),
  ]);
  return groupBank(outlines, questions.map((q) => q.lesson));
}

/**
 * Copy workbooks into the shared exercise bank and return exercise ids by
 * source_ref. Running it again updates the rows in place and never touches
 * questions already frozen into an assignment or live session.
 */
async function storeWorkbooks(workbooks: readonly Workbook[]): Promise<Map<string | null, string>> {
  const supabase = getSupabase();
  const { data: exercises } = await supabase
    .from("exercises")
    .upsert(exerciseRows(workbooks), { onConflict: "source_ref" })
    .select("id, source_ref")
    .throwOnError();
  const idByRef = new Map(exercises.map((e) => [e.source_ref, e.id]));
  await supabase
    .from("questions")
    .upsert(workbookQuestionRows(workbooks, idByRef), { onConflict: "source_ref" })
    .throwOnError();
  return idByRef;
}

/** The lessons that exercises belong to: "bai-26/rb/26-RB1" is in "bai-26". */
export function workbookIdsOf(refs: readonly string[]): string[] {
  return [...new Set(refs.map((ref) => ref.split("/")[0]))];
}

/** Questions of whole exercises, ready to freeze into an assignment, in textbook order. */
export async function freezeExercises(refs: readonly string[]): Promise<WorkbookQuestion[]> {
  if (refs.length === 0) return [];
  const wanted = new Set(refs);
  const refsOf = (w: Workbook) => w.parts.flatMap((p) => p.groups.map((g) => groupResultId(w, p, g)));
  const workbooks = await loadWorkbooks(workbookIdsOf(refs));
  const ordered = workbooks.flatMap(refsOf).filter((ref) => wanted.has(ref));
  if (ordered.length !== wanted.size) throw new Error("unknown exercise");

  const idByRef = await storeWorkbooks(workbooks);
  const exerciseIds = ordered.map((ref) => idByRef.get(ref) ?? "");
  const { data: rows } = await getSupabase()
    .from("questions")
    .select("id, exercise_id, content")
    .in("exercise_id", exerciseIds)
    .order("position")
    .throwOnError();
  return exerciseIds.flatMap((exerciseId) =>
    rows
      .filter((r) => r.exercise_id === exerciseId)
      .map((r) => workbookQuestion(r.id, exerciseId, WorkbookItemSchema.parse(r.content))),
  );
}
