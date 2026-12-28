"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Folder, Plus } from "lucide-react";
import Link from "next/link";
import { Loading } from "@/components/lms/Loading";
import { BANK, FLASHCARD } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { JLPT_LEVELS } from "@/domain/workbook";
import { useOptionalLessonParam } from "@/lib/use-id-param";
import { flashcardLessonsQuery } from "@/lib/flashcards";
import { loadExerciseBank, type BankLesson } from "@/lib/exercise-bank";

/** A block that stands out from the white panel, on the planner's note paper. */
const BLOCK = "rounded-2xl border-[1.5px] border-[color:var(--paper-frame)] bg-[color:var(--paper-note)] px-4 py-2";

function PartCard({ lesson, part }: { lesson: number; part: BankLesson["parts"][number] }) {
  const questions = part.exercises.reduce((sum, e) => sum + e.questions, 0);
  return (
    <details className={`group open:pb-3 ${BLOCK}`}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1">
        <ChevronRight
          aria-hidden
          size={18}
          className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        <span className="min-w-0 flex-1 py-1">
          <span className="block text-lg font-bold">{part.title}</span>
          <span className="block text-sm text-muted">{BANK.count(part.exercises.length, questions)}</span>
        </span>
        <Link
          href={part.href}
          className="pill bg-surface text-sm"
        >
          {BANK.open}
        </Link>
        <Link
          href={ROUTES.teacherNewAssignmentForPart(lesson, part.id)}
          className="pill bg-primary text-sm"
        >
          {BANK.assign}
        </Link>
      </summary>
      <ul className="mt-2">
        {part.exercises.map((e) => (
          <li
            key={e.id}
            className="flex justify-between gap-3 border-t border-[color:var(--line)] py-2"
          >
            <span>{e.title}</span>
            <span className="shrink-0 text-sm text-muted">{BANK.questionCount(e.questions)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** First level of the bank: one folder per lesson. */
function LessonFolders({ lessons }: { lessons: BankLesson[] }) {
  return JLPT_LEVELS.map(({ level, first, last }) => {
    const own = lessons.filter((l) => l.lesson >= first && l.lesson <= last);
    return (
      own.length > 0 && (
        <div
          key={level}
          className="space-y-2"
        >
          <h2 className="font-head text-fluid-h2">{level}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
            {own.map(({ lesson, parts }) => (
              <Link
                key={lesson}
                href={ROUTES.teacherExercisesOf(lesson)}
                className={`flex items-center gap-3 hover:border-[color:var(--ink)] ${BLOCK}`}
              >
                <Folder
                  aria-hidden
                  className="shrink-0"
                />
                <span className="py-1">
                  <span className="block text-lg font-bold">{BANK.lesson(lesson)}</span>
                  <span className="block text-sm text-muted">{BANK.partCount(parts.length)}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )
    );
  });
}

/** Second level: the parts of one lesson, each ready to assign. */
function LessonParts({ current }: { current: BankLesson }) {
  const { data: withCards } = useQuery(flashcardLessonsQuery);
  const hasFlashcards = withCards?.some((l) => l.lesson === current.lesson);
  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      {hasFlashcards && (
        <div className={`flex items-center gap-3 ${BLOCK}`}>
          <h2 className="flex-1 py-2.5 text-lg font-bold">{FLASHCARD.title}</h2>
          <Link
            href={ROUTES.flashcardsOf(current.lesson)}
            className="pill bg-surface text-sm"
          >
            {BANK.open}
          </Link>
        </div>
      )}
      {current.parts.map((part) => (
        <PartCard
          key={part.id}
          lesson={current.lesson}
          part={part}
        />
      ))}
      {current.singleQuestions > 0 && (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 ${BLOCK}`}>
          <div className="flex-1 py-1">
            <h2 className="text-lg font-bold">{BANK.singleQuestions}</h2>
            <p className="text-sm text-muted">{BANK.questionCount(current.singleQuestions)}</p>
          </div>
          <Link
            href={ROUTES.teacherNewAssignmentForLesson(current.lesson)}
            className="pill bg-primary text-sm"
          >
            {BANK.assign}
          </Link>
        </div>
      )}
    </div>
  );
}

/** Everything that can be given as homework: lessons, then the parts of one lesson. */
export default function ExerciseBankPage() {
  const picked = useOptionalLessonParam();
  const { data: lessons } = useQuery({ queryKey: ["exercise-bank"], queryFn: loadExerciseBank });
  if (!lessons) return <Loading />;
  const current = lessons.find((l) => l.lesson === picked);

  return (
    <section className="panel mx-auto max-w-5xl space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <nav
          aria-label={BANK.path}
          className="flex flex-wrap items-center gap-2 font-head text-fluid-h1"
        >
          {current ? (
            <>
              <Link
                href={ROUTES.teacherExercises}
                className="text-muted underline-offset-4 hover:underline"
              >
                {BANK.title}
              </Link>
              <ChevronRight aria-hidden />
              <h1>{BANK.lesson(current.lesson)}</h1>
            </>
          ) : (
            <h1>{BANK.title}</h1>
          )}
        </nav>
        <Link
          href={ROUTES.teacherImports}
          className="pill bg-surface text-sm"
        >
          <Plus
            aria-hidden
            size={16}
          />
          {BANK.addFromPdf}
        </Link>
      </div>
      {lessons.length === 0 && <p>{BANK.empty}</p>}
      {current ? <LessonParts current={current} /> : <LessonFolders lessons={lessons} />}
    </section>
  );
}
