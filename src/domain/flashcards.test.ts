import { describe, expect, it } from "vitest";
import { SAMPLE_FLASHCARDS } from "@/test/sample-flashcards";
import {
  answerQuiz,
  buildQuiz,
  countFlip,
  deckTotals,
  flashcardProblems,
  hardestFirst,
  isWordRight,
  openDeck,
  quizScore,
  restartDeck,
  swipe,
  undoSwipe,
  wrongIds,
  type Shuffle,
} from "./flashcards";

const { vocab } = SAMPLE_FLASHCARDS;
const byKana = (kana: string) => {
  const card = vocab.find((c) => c.kana === kana);
  if (!card) throw new Error(kana);
  return card;
};
const inOrder: Shuffle = (list) => [...list];

describe("learning a deck", () => {
  const ids = ["a", "b", "c"];

  it("takes known cards out and puts the others at the back", () => {
    let deck = openDeck(ids, {});
    deck = swipe(countFlip(deck), false);
    expect(deck.queue).toEqual(["b", "c", "a"]);
    deck = swipe(deck, true);
    expect(deck.queue).toEqual(["c", "a"]);
    expect(deck.stats).toEqual({ a: { flips: 1, again: 1, known: false }, b: { flips: 0, again: 0, known: true } });
    expect(deckTotals(ids, deck.stats)).toEqual({ known: 1, total: 3, flips: 1 });
  });

  it("takes back the last swipe once, to either side", () => {
    const start = countFlip(openDeck(ids, {}));
    for (const known of [true, false]) {
      const back = undoSwipe(swipe(start, known));
      expect(back.queue).toEqual(ids);
      expect(back.stats.a).toEqual({ flips: 1, again: 0, known: false });
      expect(undoSwipe(back)).toBe(back);
    }
  });

  it("continues where the student stopped", () => {
    const { stats } = swipe(swipe(openDeck(ids, {}), false), true);
    expect(openDeck(ids, stats).queue).toEqual(["c", "a"]);
  });

  it("starts again with the counts kept, and does nothing on an empty deck", () => {
    const done = ids.reduce((deck) => swipe(countFlip(deck), true), openDeck(ids, {}));
    expect(done.queue).toEqual([]);
    expect(swipe(done, true)).toBe(done);
    expect(countFlip(done)).toBe(done);
    const again = restartDeck(ids, done);
    expect(again.queue).toEqual(ids);
    expect(deckTotals(ids, again.stats)).toEqual({ known: 0, total: 3, flips: 3 });
    // Only one word type: the other cards stay known.
    expect(deckTotals(ids, restartDeck(["b"], done).stats).known).toBe(2);
  });

  it("counts only cards the lesson still has, hardest first", () => {
    const stats = { a: { flips: 5, again: 0, known: true }, b: { flips: 1, again: 2, known: false }, gone: { flips: 9, again: 9, known: true } };
    expect(deckTotals(ids, stats)).toEqual({ known: 1, total: 3, flips: 6 });
    expect(hardestFirst(ids.map((id) => ({ id })), stats).map((c) => c.id)).toEqual(["b", "a", "c"]);
  });
});

describe("isWordRight", () => {
  it.each([
    ["たべます", "たべます"],
    ["たべます", "食べます"],
    ["たべます", " tabemasu。"],
    ["コーヒー", "コーヒー"],
    ["コーヒー", "こおひい"],
    ["つくります、とります", "撮ります"],
    ["つくります、とります", "つくります"],
    ["[お]ちゃ", "ちゃ"],
    ["[お]ちゃ", "お茶"],
  ])("%s accepts %s", (kana, given) => expect(isWordRight(byKana(kana), given)).toBe(true));

  it.each([
    ["たべます", "のみます"],
    ["たべます", ""],
    ["たべます", "。"],
    ["コーヒー", "コヒー"],
  ])("%s refuses %s", (kana, given) => expect(isWordRight(byKana(kana), given)).toBe(false));
});

describe("the exercise", () => {
  it("asks every word once, half of them as a choice between four kanji words", () => {
    const quiz = buildQuiz(vocab);
    expect(quiz.questions).toHaveLength(vocab.filter((c) => c.quiz).length);
    expect(quiz.questions.map((q) => q.id)).not.toContain("～さん");
    const choices = quiz.questions.filter((q) => q.choices);
    expect(choices).toHaveLength(4);
    for (const q of choices) {
      expect(new Set(q.choices).size).toBe(4);
      expect(q.choices).toContain(q.id);
      expect(q.choices?.every((id) => vocab.find((c) => c.id === id)?.ja)).toBe(true);
    }
  });

  it("puts verbs beside a verb", () => {
    const [first] = buildQuiz(vocab, null, inOrder).questions;
    expect(first.choices).toEqual(["食べます", "飲みます", "行きます", "見ます"]);
  });

  it("scores a run and asks the wrong words again", () => {
    let quiz = buildQuiz(vocab, null, inOrder);
    for (const { id } of quiz.questions) {
      const card = vocab.find((c) => c.id === id);
      if (card) quiz = answerQuiz(quiz, card, id === "食べます" || id === "コーヒー" ? "x" : id);
    }
    expect(quizScore(quiz)).toEqual({ right: 6, total: 8, percent: 75 });
    expect(wrongIds(quiz)).toEqual(["食べます", "コーヒー"]);
    const retry = buildQuiz(vocab, wrongIds(quiz));
    expect(retry.partial).toBe(true);
    expect(retry.questions).toHaveLength(2);
  });
});

describe("flashcardProblems", () => {
  it("finds repeated cards and kanji without a reading", () => {
    expect(flashcardProblems(SAMPLE_FLASHCARDS)).toEqual([]);
    const broken = { ...vocab[0], example: "食べます。" };
    expect(flashcardProblems({ vocab: [vocab[0], broken], kanji: [] })).toEqual(["repeated: 食べます", "no furigana: 食べます。"]);
  });
});
