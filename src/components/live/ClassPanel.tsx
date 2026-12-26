"use client";

import { Check, Eye, EyeOff, X } from "lucide-react";
import { useState } from "react";
import { JaText } from "@/components/exams/JaText";
import { LIVE_COMPACT_FROM, PERCENT } from "@/constants/app";
import { LIVE } from "@/constants/labels.vi";
import type { LiveAnswerRow, LiveAnswerValue } from "@/domain/live-class";

const FIRST_CHOICE = "A".charCodeAt(0);

function answerLabel(answer: LiveAnswerValue): string {
  if (typeof answer === "number") return String.fromCharCode(FIRST_CHOICE + answer);
  return answer.join(" / ");
}

function isRight(row: LiveAnswerRow) {
  return row.score === row.maxScore;
}

function Mark({ isRight }: { isRight: boolean }) {
  const Icon = isRight ? Check : X;
  return (
    <Icon
      aria-label={isRight ? LIVE.right : LIVE.wrong}
      size={18}
      className="shrink-0"
    />
  );
}

interface Props {
  students: { id: string; name: string }[];
  connected: readonly string[];
  answers: readonly LiveAnswerRow[];
  revealed: boolean;
}

/** The whole class at a glance: a name lights up when that student has answered. */
export function ClassPanel({ students, connected, answers, revealed }: Props) {
  const [showAnswers, setShowAnswers] = useState(false);
  const answerOf = new Map(answers.map((a) => [a.studentId, a]));
  const answered = students.filter((s) => answerOf.has(s.id)).length;
  const right = answers.filter(isRight).length;

  return (
    <aside className="panel flex max-h-full min-h-0 flex-col gap-3 p-4">
      <div className="flex items-baseline gap-3">
        <strong
          aria-live="polite"
          className="font-head text-5xl leading-none 2xl:text-7xl"
        >
          {LIVE.answeredOf(answered, students.length)}
        </strong>
        <span className="text-lg text-muted 2xl:text-2xl">
          {revealed ? LIVE.rightOf(right, answered) : LIVE.answered}
        </span>
      </div>
      <div
        aria-hidden
        className="h-3 shrink-0 overflow-hidden rounded-full bg-stripe"
      >
        <div
          className="h-full rounded-full bg-[color:var(--pick-line)] transition-[width] motion-reduce:transition-none"
          style={{ width: `${students.length === 0 ? 0 : (answered / students.length) * PERCENT}%` }}
        />
      </div>
      <ul
        aria-label={LIVE.students}
        className="group grid min-h-0 auto-rows-min grid-cols-2 gap-2 overflow-y-auto data-[compact=true]:gap-1.5"
        data-compact={students.length >= LIVE_COMPACT_FROM}
      >
        {students.map(({ id, name }) => {
          const row = answerOf.get(id);
          const isOnline = connected.includes(id);
          const tone = !row
            ? "border-[color:var(--line)]"
            : !revealed
              ? "border-[color:var(--pick-line)] bg-[color:var(--pick)] font-bold"
              : isRight(row)
                ? "border-[color:var(--good-line)] bg-good font-bold"
                : "border-[color:var(--bad-line)] bg-bad font-bold";
          return (
            <li
              key={id}
              data-answered={row !== undefined}
              title={isOnline ? undefined : LIVE.offline}
              className={`rounded-xl border-[1.5px] px-3 py-1.5 text-lg group-data-[compact=true]:px-2 group-data-[compact=true]:py-0.5 group-data-[compact=true]:text-base 2xl:text-2xl 2xl:group-data-[compact=true]:text-xl ${tone} ${isOnline ? "" : "border-dashed opacity-60"}`}
            >
              <span className="flex items-center gap-1">
                <span className="min-w-0 flex-1 break-words">{name}</span>
                {!isOnline && <span className="sr-only">{LIVE.offline}</span>}
                {row && revealed && <Mark isRight={isRight(row)} />}
              </span>
              {row && showAnswers && (
                <JaText
                  text={answerLabel(row.answer)}
                  className="block break-words text-base font-normal 2xl:text-xl"
                />
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        aria-pressed={showAnswers}
        className="pill self-start bg-surface text-sm"
        onClick={() => setShowAnswers(!showAnswers)}
      >
        {showAnswers ? (
          <EyeOff
            aria-hidden
            size={16}
          />
        ) : (
          <Eye
            aria-hidden
            size={16}
          />
        )}
        {showAnswers ? LIVE.hideAnswers : LIVE.showAnswers}
      </button>
    </aside>
  );
}
