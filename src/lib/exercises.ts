// Turns the lesson homework in private lesson files (table workbooks) into exercise-bank rows, so
// homework and the live classroom share one set of questions.
import { WORKBOOK_KANJI_PART, WORKBOOK_SESSION_ONE_PARTS, WORKBOOK_VOCAB_PART } from "@/constants/app";
import {
  groupResultId,
  itemPoints,
  type Workbook,
  type WorkbookGroup,
  type WorkbookItem,
  type WorkbookPart,
} from "@/domain/workbook";
import type { Database } from "./supabase/database.types";

type ExerciseInsert = Database["public"]["Tables"]["exercises"]["Insert"];
type QuestionInsert = Database["public"]["Tables"]["questions"]["Insert"];

interface GroupEntry {
  workbook: Workbook;
  part: WorkbookPart;
  group: WorkbookGroup;
  /** Same id V1 results use, e.g. "bai-26/rb/26-RB1", so old results can be matched. */
  ref: string;
  sessionNo: 1 | 2;
}

function groupEntries(workbooks: readonly Workbook[]): GroupEntry[] {
  return workbooks.flatMap((workbook) =>
    workbook.parts.flatMap((part) =>
      part.groups.map((group) => ({
        workbook,
        part,
        group,
        ref: groupResultId(workbook, part, group),
        sessionNo: WORKBOOK_SESSION_ONE_PARTS.has(part.id) ? 1 : 2,
      })),
    ),
  );
}

export function exerciseRows(workbooks: readonly Workbook[]): ExerciseInsert[] {
  return groupEntries(workbooks).map(({ workbook, part, group, ref, sessionNo }, position) => ({
    lesson: workbook.lesson,
    session_no: sessionNo,
    part: part.title,
    title: group.title,
    instruction: group.instruction ?? null,
    layout: {
      ...(group.examples ? { examples: group.examples } : {}),
      ...(group.wordBox ? { wordBox: group.wordBox } : {}),
      ...(group.columns ? { columns: group.columns } : {}),
      ...(group.images ? { images: group.images } : {}),
    },
    source_ref: ref,
    position,
  }));
}

function itemPrompt(item: WorkbookItem): string {
  if (item.kind !== "table") return item.prompt;
  return item.cells.flatMap((c) => ("given" in c ? [c.given] : [])).join(" / ");
}

function skillOf(partId: string): NonNullable<QuestionInsert["skill"]> {
  if (partId === WORKBOOK_KANJI_PART) return "kanji";
  return partId === WORKBOOK_VOCAB_PART ? "vocab" : "grammar";
}

export function workbookQuestionRows(
  workbooks: readonly Workbook[],
  exerciseIdByRef: ReadonlyMap<string | null, string>,
): QuestionInsert[] {
  return groupEntries(workbooks).flatMap(({ workbook, part, group, ref, sessionNo }) => {
    const exerciseId = exerciseIdByRef.get(ref);
    if (!exerciseId) throw new Error(`exercise ${ref} was not stored`);
    return group.items.map((item, position) => ({
      exercise_id: exerciseId,
      position,
      lesson: workbook.lesson,
      session: sessionNo,
      skill: skillOf(part.id),
      kind: item.kind,
      prompt: itemPrompt(item),
      choices: item.kind === "choice" ? item.choices : null,
      correct_index: item.kind === "choice" ? item.correctIndex : null,
      accepted_answers: null,
      content: item,
      max_score: itemPoints(item),
      explanation_vi: item.kind === "table" ? null : (item.note ?? null),
      source: "workbook" as const,
      source_ref: `${ref}/${item.id}`,
    }));
  });
}
