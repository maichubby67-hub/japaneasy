import type { PublicQuestion, Question } from "./types";

/**
 * Remove answers before a question leaves the server. Built field by field
 * (not by deleting keys) so a new answer field can never leak by accident.
 */
export function toPublicQuestion(q: Question): PublicQuestion {
  const extra = {
    ...(q.hint === undefined ? {} : { hint: q.hint }),
    ...(q.passage === undefined ? {} : { passage: q.passage }),
  };
  return q.kind === "choice"
    ? { id: q.id, kind: "choice", prompt: q.prompt, ...extra, choices: [...q.choices] }
    : { id: q.id, kind: "fill", prompt: q.prompt, ...extra };
}
