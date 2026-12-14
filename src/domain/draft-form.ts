// The review editor edits choices and accepted answers as one-per-line text;
// these helpers convert between that form shape and DraftQuestion.
import { DraftQuestionSchema, type DraftQuestion } from "./schemas";
import type { Skill } from "./types";

export interface DraftFormRow {
  kind: "choice" | "fill";
  lesson: number;
  session: 1 | 2;
  skill: Skill;
  prompt: string;
  passage: string;
  choicesText: string;
  correctIndex: number;
  acceptedText: string;
}

const lines = (text: string) =>
  text
    .split(/\r?\n/u)
    .map((l) => l.trim())
    .filter(Boolean);

export function draftToRow(d: DraftQuestion): DraftFormRow {
  return {
    kind: d.kind,
    lesson: d.lesson,
    session: d.session,
    skill: d.skill,
    prompt: d.prompt,
    passage: d.passage ?? "",
    choicesText: d.kind === "choice" ? d.choices.join("\n") : "",
    correctIndex: d.kind === "choice" ? d.correctIndex : 0,
    acceptedText: d.kind === "fill" ? d.acceptedAnswers.join("\n") : "",
  };
}

export function rowToDraftInput(r: DraftFormRow): unknown {
  const base = {
    lesson: Number(r.lesson),
    session: Number(r.session),
    skill: r.skill,
    prompt: r.prompt,
    ...(r.passage.trim() ? { passage: r.passage } : {}),
  };
  return r.kind === "choice"
    ? { ...base, kind: "choice", choices: lines(r.choicesText), correctIndex: Number(r.correctIndex) }
    : { ...base, kind: "fill", acceptedAnswers: lines(r.acceptedText) };
}

/** Validate every row; returns drafts or the 1-based numbers of invalid rows. */
export function rowsToDrafts(
  rows: DraftFormRow[],
): { ok: true; drafts: DraftQuestion[] } | { ok: false; invalid: number[] } {
  const results = rows.map((r) => DraftQuestionSchema.safeParse(rowToDraftInput(r)));
  const invalid = results.flatMap((r, i) => (r.success ? [] : [i + 1]));
  if (invalid.length) return { ok: false, invalid };
  return { ok: true, drafts: results.map((r) => r.data!) };
}

export function choiceLines(choicesText: string): string[] {
  return lines(choicesText);
}
