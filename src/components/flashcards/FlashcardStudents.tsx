"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { Fragment, useState } from "react";
import { ProgressBar } from "@/components/exams/ProgressBar";
import { Loading } from "@/components/lms/Loading";
import { inputClass, LESSON_OPTIONS } from "@/components/lms/fields";
import { N4_FIRST_LESSON } from "@/constants/app";
import { BANK, FLASHCARD } from "@/constants/labels.vi";
import { DECKS } from "@/domain/flashcards";
import { flashcardStudentsQuery, lastFlashcardLessonQuery } from "@/lib/flashcards";
import { formatDateTime } from "@/lib/format";
import { workbookQuery } from "@/lib/workbooks";
import { CardTable } from "./CardTable";

/** The teacher's view: how far each student is with the flashcards of a lesson. */
export function FlashcardStudents() {
  const { data: lastLesson } = useQuery(lastFlashcardLessonQuery);
  const [picked, setPicked] = useState<number | null>(null);
  if (lastLesson === undefined) return <Loading />;
  const lesson = picked ?? lastLesson ?? N4_FIRST_LESSON;
  return (
    <section className="panel space-y-4 p-4 md:p-5">
      <label className="flex items-center gap-3">
        <span className="font-bold">{FLASHCARD.lesson}</span>
        <select
          value={lesson}
          className={`${inputClass} max-w-36`}
          onChange={(e) => setPicked(Number(e.target.value))}
        >
          {LESSON_OPTIONS.map((n) => (
            <option
              key={n}
              value={n}
            >
              {BANK.lesson(n)}
            </option>
          ))}
        </select>
      </label>
      <StudentTable lesson={lesson} />
    </section>
  );
}

function StudentTable({ lesson }: { lesson: number }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: students } = useQuery({ ...flashcardStudentsQuery(lesson), placeholderData: keepPreviousData });
  const { data: workbook } = useQuery(workbookQuery(`bai-${lesson}`));
  if (!students) return <Loading compact />;
  if (students.length === 0) return <p>{FLASHCARD.noStudents}</p>;
  const { studentColumns: columns } = FLASHCARD;
  const flashcards = workbook?.flashcards;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] text-left">
        <thead className="text-sm text-muted">
          <tr>
            {Object.entries(columns).map(([key, label]) => (
              <th
                key={key}
                className="py-2 pr-3"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {students.map(({ id, name, decks, flips, updatedAt }) => {
            const isOpen = id === openId;
            const best = decks.vocab?.bestScore ?? null;
            return (
              <Fragment key={id}>
                <tr className="border-t border-ink">
                  <td className="py-1.5 pr-3">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      className="flex min-h-9 items-center gap-1 text-left font-bold"
                      onClick={() => setOpenId(isOpen ? null : id)}
                    >
                      <ChevronRight
                        aria-hidden
                        size={18}
                        className={`shrink-0 transition-transform motion-reduce:transition-none ${isOpen ? "rotate-90" : ""}`}
                      />
                      {name}
                    </button>
                  </td>
                  {DECKS.map((deck) => {
                    const own = decks[deck];
                    return (
                      <td
                        key={deck}
                        className="w-1/5 py-1.5 pr-4"
                      >
                        {own ? (
                          <>
                            <span className="text-sm">{FLASHCARD.known(own.known, own.total)}</span>
                            <ProgressBar
                              value={own.known}
                              total={own.total}
                            />
                          </>
                        ) : (
                          <span className="text-muted">{FLASHCARD.notDone}</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="py-1.5 pr-3">{flips}</td>
                  <td className="py-1.5 pr-3">
                    {best === null ? <span className="text-muted">{FLASHCARD.notDone}</span> : best}
                  </td>
                  <td className="py-1.5">{formatDateTime(updatedAt)}</td>
                </tr>
                {isOpen && flashcards && (
                  <tr>
                    <td
                      colSpan={Object.keys(columns).length}
                      className="pb-3"
                    >
                      <div className="grid items-start gap-5 rounded-2xl bg-stripe p-3 xl:grid-cols-2">
                        {DECKS.map((deck) => {
                          const own = decks[deck];
                          return (
                            own && (
                              <CardTable
                                key={deck}
                                deck={deck}
                                flashcards={flashcards}
                                stats={own.stats}
                              />
                            )
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
