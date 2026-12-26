// Whole workbook exercises given as homework. Each exercise is submitted and
// graded on its own; one homework may hold several, plus single questions.
import { z } from "zod";
import {
  isItemAnswered,
  itemPoints,
  itemScore,
  WorkbookGroupSchema,
  WorkbookItemSchema,
  type Blank,
  type WorkbookAnswer,
  type WorkbookGroup,
  type WorkbookItem,
} from "./workbook";

/** A workbook question frozen into an assignment (answers included; server-only). */
export const WorkbookQuestionSchema = z.object({
  id: z.string(),
  kind: z.literal("workbook"),
  exerciseId: z.string(),
  /** One point per answer box. */
  points: z.number().int().positive(),
  item: WorkbookItemSchema,
});
export type WorkbookQuestion = z.infer<typeof WorkbookQuestionSchema>;

export function workbookQuestion(id: string, exerciseId: string, item: WorkbookItem): WorkbookQuestion {
  return { id, kind: "workbook", exerciseId, points: itemPoints(item), item };
}

/** What surrounds the questions of an exercise: examples, word box, table columns, pictures. */
export const ExerciseLayoutSchema = WorkbookGroupSchema.pick({
  examples: true,
  wordBox: true,
  columns: true,
  images: true,
}).partial();

export interface ExerciseHeader {
  id: string;
  part: string;
  title: string;
  instruction: string | null;
  layout: unknown;
}

export type WorkbookAnswers = Record<string, WorkbookAnswer>;

/** One exercise as the student's page shows it. */
export interface HomeworkExercise {
  part: string;
  /** Items carry question ids. Answers are blank until the exercise is submitted. */
  group: WorkbookGroup;
  /** What the student submitted; null while the exercise is open. */
  submitted: WorkbookAnswers | null;
}

function publicBlank(blank: Blank): Blank {
  return { mode: blank.mode, keys: [], ...(blank.prefix === undefined ? {} : { prefix: blank.prefix }) };
}

/** No choice has this index, so an open question never tells which one is right. */
const HIDDEN_INDEX = -1;

/** Remove answers before an open exercise leaves the server. Built field by field, so nothing leaks by accident. */
export function toPublicItem(item: WorkbookItem): WorkbookItem {
  switch (item.kind) {
    case "choice":
      return { id: item.id, kind: "choice", prompt: item.prompt, choices: [...item.choices], correctIndex: HIDDEN_INDEX };
    case "blanks":
      return {
        id: item.id,
        kind: "blanks",
        prompt: item.prompt,
        inline: item.inline,
        blanks: item.blanks.map(publicBlank),
      };
    case "table":
      return {
        id: item.id,
        kind: "table",
        cells: item.cells.map((c) => ("given" in c ? { given: c.given } : { blank: publicBlank(c.blank) })),
      };
  }
}

/**
 * Exercises of a homework in the order they were assigned. `answers` holds
 * every submitted answer by question id; an exercise shows its key only when
 * all of its questions are in there.
 */
export function buildExercises(
  questions: readonly WorkbookQuestion[],
  headers: readonly ExerciseHeader[],
  answers: WorkbookAnswers,
): HomeworkExercise[] {
  const headerOf = new Map(headers.map((h) => [h.id, h]));
  return [...Map.groupBy(questions, (q) => q.exerciseId)].map(([exerciseId, own]) => {
    const header = headerOf.get(exerciseId);
    const layout = ExerciseLayoutSchema.safeParse(header?.layout);
    const submitted = own.every((q) => q.id in answers);
    const items = own.map((q) => ({ ...(submitted ? q.item : toPublicItem(q.item)), id: q.id }));
    return {
      part: header?.part ?? "",
      group: {
        id: exerciseId,
        title: header?.title ?? "",
        ...(header?.instruction ? { instruction: header.instruction } : {}),
        ...(layout.success ? layout.data : {}),
        items,
      },
      submitted: submitted ? Object.fromEntries(own.map((q) => [q.id, answers[q.id]])) : null,
    };
  });
}

export interface GradedAnswer {
  questionId: string;
  answer: Exclude<WorkbookAnswer, null>;
  score: number;
  maxScore: number;
}

/** Grade one exercise; null when a box is still empty, because only whole exercises are submitted. */
export function gradeExercise(
  questions: readonly WorkbookQuestion[],
  answers: WorkbookAnswers,
): GradedAnswer[] | null {
  const graded = questions.flatMap((q) => {
    const answer = answers[q.id];
    if (answer === undefined || answer === null || !isItemAnswered(q.item, answer)) return [];
    return [{ questionId: q.id, answer, score: itemScore(q.item, answer), maxScore: q.points }];
  });
  return graded.length === questions.length ? graded : null;
}

/** The running total kept on the attempt: points earned out of the points answered so far. */
export function sumScores(rows: readonly { score: number; max_score: number }[]) {
  return {
    score: rows.reduce((sum, r) => sum + r.score, 0),
    max_score: rows.reduce((sum, r) => sum + r.max_score, 0),
  };
}
