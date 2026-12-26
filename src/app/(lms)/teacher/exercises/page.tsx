"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { BANK } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { JLPT_LEVELS } from "@/domain/workbook";
import { loadExerciseBank, type BankLesson } from "@/lib/exercise-bank";

function PartCard({ lesson, part }: { lesson: number; part: BankLesson["parts"][number] }) {
  const questions = part.exercises.reduce((sum, e) => sum + e.questions, 0);
  return (
    <details className="group rounded-2xl border-[1.5px] border-[color:var(--line)] px-4 py-2 open:pb-3">
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1">
        <ChevronRight
          aria-hidden
          size={18}
          className="shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        <span className="min-w-0 flex-1 py-1">
          <span className="block font-bold">{part.title}</span>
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

/** Everything that can be given as homework, by lesson. */
export default function ExerciseBankPage() {
  const [picked, setPicked] = useState<number | null>(null);
  const { data: lessons } = useQuery({ queryKey: ["exercise-bank"], queryFn: loadExerciseBank });
  if (!lessons) return <Loading />;
  const current = lessons.find((l) => l.lesson === picked) ?? lessons[0];

  const addFromPdf = (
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
  );
  if (!current) {
    return (
      <section className="panel space-y-3 p-5">
        <p>{BANK.empty}</p>
        {addFromPdf}
      </section>
    );
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav
        aria-label={BANK.pickLesson}
        className="panel space-y-4 p-4"
      >
        {JLPT_LEVELS.map(({ level, first, last }) => {
          const own = lessons.filter((l) => l.lesson >= first && l.lesson <= last);
          return (
            own.length > 0 && (
              <div key={level}>
                <h2 className="pb-2 font-bold">{level}</h2>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
                  {own.map(({ lesson }) => (
                    <button
                      key={lesson}
                      type="button"
                      aria-pressed={lesson === current.lesson}
                      className={`min-h-11 rounded-xl border-[1.5px] ${
                        lesson === current.lesson
                          ? "border-[color:var(--pick-line)] bg-[color:var(--pick)] font-bold"
                          : "border-[color:var(--line)] bg-surface"
                      }`}
                      onClick={() => setPicked(lesson)}
                    >
                      {BANK.lesson(lesson)}
                    </button>
                  ))}
                </div>
              </div>
            )
          );
        })}
      </nav>

      <section className="panel space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
          <h1 className="font-head text-fluid-h1">{BANK.title(current.lesson)}</h1>
          {addFromPdf}
        </div>
        {current.parts.map((part) => (
          <PartCard
            key={part.id}
            lesson={current.lesson}
            part={part}
          />
        ))}
        {current.singleQuestions > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border-[1.5px] border-[color:var(--line)] px-4 py-2">
            <div className="flex-1 py-1">
              <h2 className="font-bold">{BANK.singleQuestions}</h2>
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
      </section>
    </div>
  );
}
