// Small helpers that keep lesson files short and uniform.
import type { Question, VocabItem } from "@/domain/types";

export function choice(
  id: string,
  prompt: string,
  choices: string[],
  correctIndex: number,
): Question {
  return { id, kind: "choice", prompt, choices, correctIndex };
}

export function fill(id: string, prompt: string, ...acceptedAnswers: string[]): Question {
  return { id, kind: "fill", prompt, acceptedAnswers };
}

/** Vocabulary entry; `word` is the kana form used on flashcards. */
export function vocab(
  kana: string,
  kanji: string,
  hanViet: string,
  meaningVi: string,
  example: string,
  exampleVi: string,
): VocabItem {
  return { word: kana, kana, kanji, hanViet, meaningVi, example, exampleVi };
}
