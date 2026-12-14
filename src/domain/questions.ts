import type { PublicQuestion, Question } from "./types";

/**
 * Remove answers before a question leaves the server. Built field by field
 * (not by deleting keys) so a new answer field can never leak by accident.
 */
export function toPublicQuestion(q: Question): PublicQuestion {
  const hint = q.hint === undefined ? {} : { hint: q.hint };
  return q.kind === "choice"
    ? { id: q.id, kind: "choice", prompt: q.prompt, ...hint, choices: [...q.choices] }
    : { id: q.id, kind: "fill", prompt: q.prompt, ...hint };
}
