// Conversions between question-bank rows and domain questions.
import type { LessonContent, Question } from "@/domain/types";
import type { Database, Tables } from "./supabase/database.types";

type QuestionInsert = Database["public"]["Tables"]["questions"]["Insert"];

/** Bank row -> domain Question (the shape frozen into assignment snapshots). */
export function rowToQuestion(row: Tables<"questions">): Question {
  const passage = row.passage ? { passage: row.passage } : {};
  return row.kind === "choice"
    ? {
        id: row.id,
        kind: "choice",
        prompt: row.prompt,
        ...passage,
        choices: row.choices ?? [],
        correctIndex: row.correct_index ?? 0,
      }
    : { id: row.id, kind: "fill", prompt: row.prompt, ...passage, acceptedAnswers: row.accepted_answers ?? [] };
}

/** Question-bank rows for the lesson content authored in src/data/lessons. */
export function seedRows(lessons: LessonContent[]): QuestionInsert[] {
  return lessons.flatMap((lesson) =>
    lesson.exerciseSets.flatMap((set) =>
      set.questions.map((q) => ({
        lesson: lesson.lesson,
        session: set.session,
        skill: set.skill,
        kind: q.kind,
        prompt: q.prompt,
        passage: set.passage ?? null,
        choices: q.kind === "choice" ? q.choices : null,
        correct_index: q.kind === "choice" ? q.correctIndex : null,
        accepted_answers: q.kind === "fill" ? q.acceptedAnswers : null,
        source: "seed" as const,
        source_ref: q.id,
      })),
    ),
  );
}
