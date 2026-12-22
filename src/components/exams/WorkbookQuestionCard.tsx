"use client";

import { EXAM } from "@/constants/labels.vi";
import type { WorkbookAnswer, WorkbookQuestion } from "@/domain/workbook";
import { JaText } from "./JaText";

interface Props {
  question: WorkbookQuestion;
  number: number;
  answer: WorkbookAnswer | undefined;
  onAnswer: (a: WorkbookAnswer) => void;
}

const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩";

/** One workbook question: choice buttons, one input per blank, or free text. */
export function WorkbookQuestionCard({ question, number, answer, onAnswer }: Props) {
  return (
    <div className="sticker space-y-3 p-4 md:p-5">
      <div className="flex gap-3">
        <span className="shrink-0 font-bold opacity-70">{number}.</span>
        <p className="whitespace-pre-line text-xl leading-loose font-bold">
          <JaText text={question.prompt} />
        </p>
      </div>

      {question.kind === "choice" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {question.choices.map((c, i) => {
            const picked = answer === i;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={picked}
                onClick={() => onAnswer(i)}
                className={`choice text-lg leading-loose ${picked ? "bg-primary" : ""}`}
              >
                {String.fromCharCode(65 + i)}. <JaText text={c} />
              </button>
            );
          })}
        </div>
      )}

      {question.kind === "text" && (
        <div className="space-y-2">
          {question.blanks.map((_, i) => {
            const values = Array.isArray(answer) ? answer : [];
            const label =
              question.blankLabels?.[i] ??
              (question.blanks.length > 1 ? (CIRCLED[i] ?? EXAM.blankN(i + 1)) : undefined);
            return (
              <label
                key={i}
                className="flex items-center gap-2"
              >
                {label && (
                  <span
                    lang="ja"
                    className="shrink-0 font-bold"
                  >
                    {label}
                  </span>
                )}
                <input
                  type="text"
                  lang="ja"
                  autoComplete="off"
                  value={values[i] ?? ""}
                  placeholder={EXAM.typePlaceholder}
                  aria-label={label ? `${EXAM.answerLabel(number)} · ${label}` : EXAM.answerLabel(number)}
                  onChange={(e) => {
                    const next = question.blanks.map((__, j) => values[j] ?? "");
                    next[i] = e.target.value;
                    onAnswer(next);
                  }}
                  className="w-full min-w-0 rounded-2xl border-[3px] border-ink bg-surface px-4 py-2 text-xl"
                />
              </label>
            );
          })}
        </div>
      )}

      {question.kind === "open" && (
        <textarea
          lang="ja"
          rows={3}
          value={typeof answer === "string" ? answer : ""}
          placeholder={EXAM.openPlaceholder}
          aria-label={EXAM.answerLabel(number)}
          onChange={(e) => onAnswer(e.target.value)}
          className="w-full rounded-2xl border-[3px] border-ink bg-surface px-4 py-2 text-xl"
        />
      )}
    </div>
  );
}
