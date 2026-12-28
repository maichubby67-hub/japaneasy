"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { ProgressBar } from "@/components/exams/ProgressBar";
import { LIVE } from "@/constants/labels.vi";
import { exerciseGrade, type LiveAnswerRow, type LiveExercise } from "@/domain/live-class";

interface Props {
  students: readonly { id: string; name: string }[];
  connected: readonly string[];
  exercises: readonly LiveExercise[];
  answers: readonly LiveAnswerRow[];
  /** Ids of the exercises whose answers the class can see. */
  revealed: ReadonlySet<string>;
  onOpen: (exerciseId: string) => void;
}

/** Who has handed in what. Scores stay hidden, as the screen is projected, until the answers are shown. */
export function ClassProgress({ students, connected, exercises, answers, revealed, onOpen }: Props) {
  const [showScores, setShowScores] = useState(false);
  const rows = students.map((s) => ({
    ...s,
    isOnline: connected.includes(s.id),
    grades: exercises.map((e) => exerciseGrade(e, answers, s.id)),
  }));

  return (
    <>
      <div className="min-h-0 overflow-auto">
        <table className="w-full border-separate border-spacing-x-1.5 border-spacing-y-1 text-lg 2xl:text-2xl">
          <thead className="sticky top-0 z-20 bg-surface">
            <tr>
              <th
                scope="col"
                className="sticky left-0 bg-surface text-left"
              >
                {LIVE.students}
              </th>
              <th aria-hidden />
              {exercises.map((e, i) => (
                <th
                  key={e.group.id}
                  scope="col"
                  className="min-w-14 font-normal"
                >
                  <button
                    type="button"
                    title={e.group.title}
                    aria-label={`${LIVE.exerciseN(i + 1)}: ${e.group.title}`}
                    className={`w-full rounded-xl border-[1.5px] border-[color:var(--line-strong)] px-2 py-1 font-bold ${revealed.has(e.group.id) ? "bg-stripe" : "bg-surface"}`}
                    onClick={() => onOpen(e.group.id)}
                  >
                    {i + 1}
                  </button>
                  <span className="block text-sm text-muted 2xl:text-lg">
                    {LIVE.answeredOf(rows.filter((r) => r.grades[i]).length, students.length)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, name, isOnline, grades }) => {
              const done = grades.filter((g) => g !== null).length;
              return (
                <tr
                  key={id}
                  className={isOnline ? "" : "opacity-60"}
                >
                  <th
                    scope="row"
                    title={isOnline ? undefined : LIVE.offline}
                    className="sticky left-0 z-10 max-w-40 break-words bg-surface pr-2 text-left font-bold md:max-w-none"
                  >
                    {name}
                    {!isOnline && <span className="sr-only"> ({LIVE.offline})</span>}
                  </th>
                  <td className="w-40 min-w-28 pr-2">
                    <span className="block text-sm 2xl:text-lg">{LIVE.answeredOf(done, exercises.length)}</span>
                    <ProgressBar
                      value={done}
                      total={exercises.length}
                    />
                  </td>
                  {grades.map((grade, i) => {
                    const key = exercises[i].group.id;
                    const isScored = showScores || revealed.has(key);
                    const tone = !grade
                      ? "border-[color:var(--line)]"
                      : !isScored
                        ? "border-[color:var(--pick-line)] bg-[color:var(--pick)]"
                        : grade.score === grade.maxScore
                          ? "border-[color:var(--good-line)] bg-good"
                          : "border-[color:var(--bad-line)] bg-bad";
                    return (
                      <td
                        key={key}
                        className={`h-10 rounded-xl border-[1.5px] text-center font-bold ${tone}`}
                      >
                        {!grade ? (
                          <span className="sr-only">{LIVE.notSubmitted}</span>
                        ) : isScored ? (
                          `${grade.score}/${grade.maxScore}`
                        ) : (
                          <Check
                            aria-label={LIVE.submitted}
                            size={20}
                            className="mx-auto"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        aria-pressed={showScores}
        className="pill shrink-0 self-start bg-surface text-sm"
        onClick={() => setShowScores(!showScores)}
      >
        {showScores ? LIVE.hideScores : LIVE.showScores}
      </button>
    </>
  );
}
