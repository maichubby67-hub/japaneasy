"use client";

import { useEffect, useRef, useState } from "react";
import { bind, unbind } from "wanakana";
import { JaText } from "@/components/exams/JaText";
import { ProgressBar } from "@/components/exams/ProgressBar";
import { FLASHCARD } from "@/constants/labels.vi";
import { plainText } from "@/domain/furigana";
import { answerQuiz, buildQuiz, quizScore, wrongIds, type Quiz, type VocabCard } from "@/domain/flashcards";

/** A box that turns romaji into kana while the student types. */
function KanaInput() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    bind(input);
    input.focus();
    return () => unbind(input);
  }, []);
  return (
    <input
      ref={ref}
      name="answer"
      lang="ja"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      aria-label={FLASHCARD.answer}
      className="field w-full max-w-md px-3 py-2 text-center text-2xl"
    />
  );
}

/** Every word of the lesson asked in Vietnamese: half typed, half multiple choice between kanji words. */
export function WordQuiz({
  cards,
  initial,
  onChange,
  onScore,
  onLeave,
}: {
  cards: readonly VocabCard[];
  initial: Quiz | null;
  onChange: (quiz: Quiz) => void;
  /** Score of a finished run over the whole lesson. */
  onScore: (percent: number) => void;
  onLeave: () => void;
}) {
  const [quiz, setQuiz] = useState<Quiz>(() => initial ?? buildQuiz(cards));
  /** The question on screen; it stays after its answer until the student goes on. */
  const [index, setIndex] = useState(quiz.answers.length);
  const cardOf = new Map(cards.map((c) => [c.id, c]));

  function update(next: Quiz) {
    setQuiz(next);
    onChange(next);
  }
  function restart(only: string[] | null) {
    update(buildQuiz(cards, only));
    setIndex(0);
  }

  const question = quiz.questions.at(index);
  const card = question && cardOf.get(question.id);
  if (!question || !card) {
    const { right, total, percent } = quizScore(quiz);
    const wrong = wrongIds(quiz);
    return (
      <div className="panel space-y-4 p-5 text-center md:p-8">
        <h2 className="font-head text-fluid-h2">{FLASHCARD.result(right, total, percent)}</h2>
        {wrong.length > 0 && (
          <ul className="mx-auto max-w-2xl divide-y divide-[color:var(--line)] text-left">
            {wrong.map((id) => (
              <li
                key={id}
                className="grid grid-cols-2 items-center gap-4 py-2"
              >
                <JaText
                  text={cardOf.get(id)?.front ?? ""}
                  className="text-xl leading-loose"
                />
                <span>{cardOf.get(id)?.vi}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap justify-center gap-2.5">
          {wrong.length > 0 && (
            <button
              type="button"
              className="pill bg-primary"
              onClick={() => restart(wrong)}
            >
              {FLASHCARD.retryWrong}
            </button>
          )}
          <button
            type="button"
            className="pill bg-surface"
            onClick={() => restart(null)}
          >
            {FLASHCARD.retryAll}
          </button>
          <button
            type="button"
            className="pill bg-surface"
            onClick={onLeave}
          >
            {FLASHCARD.backToCards}
          </button>
        </div>
      </div>
    );
  }

  const answer = quiz.answers.at(index);
  const isLast = index + 1 === quiz.questions.length;
  function give(given: string) {
    if (!card || answer) return;
    const next = answerQuiz(quiz, card, given);
    update(next);
    if (isLast && !next.partial) onScore(quizScore(next).percent);
  }

  return (
    <div className="space-y-4">
      <div className="panel space-y-1.5 px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="font-bold">{FLASHCARD.questionOf(index + 1, quiz.questions.length)}</span>
          <button
            type="button"
            className="pill bg-surface text-sm"
            onClick={onLeave}
          >
            {FLASHCARD.leave}
          </button>
        </div>
        <ProgressBar
          value={index}
          total={quiz.questions.length}
        />
      </div>
      <form
        className="panel flex flex-col items-center gap-4 p-5 text-center md:p-7"
        onSubmit={(e) => {
          e.preventDefault();
          if (answer) {
            setIndex(index + 1);
            return;
          }
          const given = String(new FormData(e.currentTarget).get("answer") ?? "").trim();
          if (given) give(given);
        }}
      >
        <p className="text-muted">{question.choices ? FLASHCARD.pickWord : FLASHCARD.typeWord}</p>
        <p className="font-head text-[clamp(1.6rem,5vw,2.4rem)] leading-tight">{card.vi}</p>
        {question.choices && (
          <div className="grid w-full max-w-2xl grid-cols-2 gap-2.5">
            {question.choices.map((id) => {
              const word = cardOf.get(id)?.ja ?? "";
              const tone = !answer ? "" : id === card.id ? "bg-good" : id === answer.given ? "bg-bad" : "";
              return (
                <button
                  key={id}
                  type="button"
                  disabled={Boolean(answer)}
                  className={`choice min-h-18 px-2 text-center text-[clamp(1.1rem,4.6vw,1.6rem)] leading-loose ${tone}`}
                  onClick={() => give(id)}
                >
                  {/* Readings would give the answer away, so they come with it. */}
                  <JaText text={answer ? word : plainText(word)} />
                </button>
              );
            })}
          </div>
        )}
        {!question.choices && !answer && <KanaInput key={question.id} />}
        {!question.choices && answer && (
          <p
            lang="ja"
            className="text-2xl"
          >
            {answer.given}
          </p>
        )}
        {answer && (
          <div
            role="status"
            className={`w-full max-w-2xl rounded-2xl px-4 py-2 ${answer.right ? "bg-good" : "bg-bad"}`}
          >
            <p className="font-bold">{answer.right ? FLASHCARD.right : FLASHCARD.wrong}</p>
            <p className="text-2xl leading-loose">
              <JaText text={card.front} />
            </p>
          </div>
        )}
        {(answer || !question.choices) && (
          <button
            key={answer ? "next" : "check"}
            type="submit"
            autoFocus={Boolean(answer)}
            className="pill bg-primary"
          >
            {!answer ? FLASHCARD.check : isLast ? FLASHCARD.showResult : FLASHCARD.next}
          </button>
        )}
      </form>
    </div>
  );
}
