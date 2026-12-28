"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ProgressBar } from "@/components/exams/ProgressBar";
import { Loading } from "@/components/lms/Loading";
import { FLASHCARD } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { JLPT_LEVELS, workbooksForLevel } from "@/domain/workbook";
import { flashcardLessonsQuery, flashcardOverviewQuery } from "@/lib/flashcards";

/** Every lesson that has flashcards, with how far the reader is. */
export function FlashcardLessons({ studentId }: { studentId: string }) {
  const { data: lessons } = useQuery(flashcardLessonsQuery);
  const { data: progress } = useQuery(flashcardOverviewQuery(studentId));
  if (!lessons || !progress) return <Loading />;
  return (
    <section className="panel mx-auto max-w-5xl space-y-4 p-5">
      <h1 className="font-head text-fluid-h1">{FLASHCARD.title}</h1>
      {lessons.length === 0 && <p>{FLASHCARD.noLessons}</p>}
      {JLPT_LEVELS.map((level) => {
        const own = workbooksForLevel(lessons, level);
        return (
          own.length > 0 && (
            <div
              key={level.level}
              className="space-y-2"
            >
              <h2 className="font-head text-fluid-h2">{level.level}</h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
                {own.map(({ lesson, title }) => {
                  const decks = progress.get(lesson) ?? [];
                  return (
                    <Link
                      key={lesson}
                      href={ROUTES.flashcardsOf(lesson)}
                      className="choice space-y-1.5 bg-surface px-4 py-3"
                    >
                      <span className="block text-lg font-bold">{title}</span>
                      <ProgressBar
                        value={decks.reduce((sum, d) => sum + d.known, 0)}
                        total={decks.reduce((sum, d) => sum + d.total, 0)}
                      />
                      <span className="block text-sm text-muted">
                        {decks.length === 0
                          ? FLASHCARD.notStarted
                          : decks.map((d) => FLASHCARD.deckCount(FLASHCARD.decks[d.deck], d.known, d.total)).join(" · ")}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )
        );
      })}
    </section>
  );
}
