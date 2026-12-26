"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { JaText } from "@/components/exams/JaText";
import { Loading } from "@/components/lms/Loading";
import { SESSION_PROGRESS } from "@/constants/labels.vi";
import { hardQuestions, sessionCutoff, type HomeworkReport } from "@/domain/session-report";
import { loadWrongAnswers } from "@/lib/session-reports";

/** A name (or "key"), then the answer boxes. */
const ROW = "grid grid-cols-[minmax(6rem,25%)_minmax(0,1fr)] items-baseline gap-3";

type HardQuestion = ReturnType<typeof hardQuestions>[number];

/** The questions most students got wrong. A question opens to show who, and which answer box. */
export function HardQuestions({ homework }: { homework: HomeworkReport[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const questions = hardQuestions(homework);
  if (questions.length === 0) return null;
  return (
    // An open question takes the whole width, so the answers fit on one line.
    <div className="rounded-2xl bg-stripe px-4 py-3 has-[[aria-expanded=true]]:col-span-full">
      <h3 className="font-bold">{SESSION_PROGRESS.hard}</h3>
      <ul>
        {questions.map((q) => {
          const id = `${q.homeworkId} ${q.id}`;
          const isOpen = id === openId;
          return (
            <li
              key={id}
              className="border-t border-[color:var(--line)] first:border-t-0"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-3 py-1.5 text-left"
                onClick={() => setOpenId(isOpen ? null : id)}
              >
                <JaText
                  text={q.label}
                  className="min-w-0"
                />
                <span
                  role="img"
                  aria-label={SESSION_PROGRESS.wrongStudents(q.wrongStudents)}
                  title={SESSION_PROGRESS.wrongStudents(q.wrongStudents)}
                  className="count-badge"
                >
                  {q.wrongStudents}
                </span>
              </button>
              {isOpen && (
                <WrongStudents
                  question={q}
                  homework={homework}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function WrongStudents({ question, homework }: { question: HardQuestion; homework: HomeworkReport[] }) {
  const cutoff = sessionCutoff(homework) ?? 0;
  const { data } = useQuery({
    queryKey: ["session-progress", "wrong", question.homeworkId, question.id, cutoff],
    queryFn: () => loadWrongAnswers(question.homeworkId, question.id, cutoff),
  });
  if (!data) return <Loading compact />;
  // The names stored with the results, so the list matches the number in the circle.
  const students = homework.find((h) => h.id === question.homeworkId)?.students ?? [];
  const nameOf = new Map(students.map((s) => [s.id, s.name]));
  return (
    <div className="mb-2 space-y-1.5 rounded-xl bg-surface px-3 py-2">
      <p className={ROW}>
        <span>{SESSION_PROGRESS.key}</span>
        <Boxes boxes={data.key.map((text) => ({ text, isRight: true }))} />
      </p>
      <ul className="space-y-1.5">
        {data.wrong
          .filter((w) => nameOf.has(w.studentId))
          .map((w) => (
            <li
              key={w.studentId}
              className={ROW}
            >
              <strong>{nameOf.get(w.studentId)}</strong>
              <Boxes boxes={w.boxes} />
            </li>
          ))}
      </ul>
    </div>
  );
}

/** Answer boxes side by side; the wrong ones are marked. */
function Boxes({ boxes }: { boxes: { text: string; isRight: boolean }[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {boxes.map((b, i) => (
        <span
          key={i}
          className={`rounded-lg px-2 ${b.isRight ? "bg-good" : "bg-bad"}`}
        >
          {!b.isRight && <span className="sr-only">{SESSION_PROGRESS.wrongBox}</span>}
          <JaText text={b.text} />
        </span>
      ))}
    </span>
  );
}
