import { N5_FIRST_LESSON, N4_LAST_LESSON } from "@/constants/app";
import type { LessonContent, Question } from "./types";

/**
 * Check a lesson file for authoring mistakes. Returns a list of problems;
 * an empty list means the lesson is valid.
 */
export function validateLesson(content: LessonContent): string[] {
  const problems: string[] = [];
  const { lesson } = content;
  if (lesson < N5_FIRST_LESSON || lesson > N4_LAST_LESSON) {
    problems.push(`lesson ${lesson} is outside ${N5_FIRST_LESSON}-${N4_LAST_LESSON}`);
  }

  const prefix = `l${lesson}-`;
  const grammarIds = new Set(content.grammarPoints.map((g) => g.id));
  const seen = new Set<string>();
  const checkId = (id: string) => {
    if (!id.startsWith(prefix)) problems.push(`${id} must start with ${prefix}`);
    if (seen.has(id)) problems.push(`duplicate id ${id}`);
    seen.add(id);
  };

  content.grammarPoints.forEach((g) => checkId(g.id));
  for (const set of content.exerciseSets) {
    checkId(set.id);
    if (set.questions.length === 0) problems.push(`${set.id} has no questions`);
    for (const gid of set.grammarPointIds) {
      if (!grammarIds.has(gid)) problems.push(`${set.id} refers to unknown ${gid}`);
    }
    for (const q of set.questions) {
      checkId(q.id);
      problems.push(...validateQuestion(q));
    }
  }
  return problems;
}

/** Check one question's answer key. Returns a list of problems. */
export function validateQuestion(q: Question): string[] {
  const problems: string[] = [];
  if (q.kind === "choice") {
    if (q.correctIndex < 0 || q.correctIndex >= q.choices.length) {
      problems.push(`${q.id} correctIndex out of range`);
    }
    if (new Set(q.choices).size !== q.choices.length) {
      problems.push(`${q.id} has duplicate choices`);
    }
  } else if (q.acceptedAnswers.length === 0) {
    problems.push(`${q.id} has no accepted answers`);
  }
  return problems;
}
