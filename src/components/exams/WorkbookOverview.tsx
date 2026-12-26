"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { latestResult } from "@/domain/exams";
import { lessonProgress, partProgress, percentScore, type Workbook } from "@/domain/workbook";
import { ExamGate } from "./ExamGate";
import { ProgressBar } from "./ProgressBar";

/** The parts of one lesson with progress (exercises submitted) and scores. */
export function WorkbookOverview({ workbook }: { workbook: Workbook }) {
  return (
    <ExamGate>
      {({ username, results }) => {
        const latestOf = (id: string) => latestResult(results, username, id);
        const lesson = lessonProgress(workbook, latestOf);
        return (
          <div className="space-y-5">
            <section className="panel space-y-3 p-5">
              <Link
                href={ROUTES.exams}
                className="flex items-center gap-1 text-sm text-muted"
              >
                <ArrowLeft
                  aria-hidden
                  size={16}
                />
                {EXAM.backToList}
              </Link>
              <h1 className="font-head text-fluid-h1">{workbook.title}</h1>
              <ProgressBar
                value={lesson.submitted}
                total={lesson.total}
              />
              <p>
                {EXAM.exercisesDone(lesson.submitted, lesson.total)}
                {lesson.score !== null && (
                  <span className="font-bold text-sage"> · {EXAM.lessonScore(lesson.score)}</span>
                )}
              </p>
            </section>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {workbook.parts.map((part) => {
                const p = partProgress(workbook, part, latestOf);
                return (
                  <li
                    key={part.id}
                    className="panel flex flex-col gap-3 p-5"
                  >
                    <h2 className="font-head text-2xl">{part.title}</h2>
                    <ProgressBar
                      value={p.submitted}
                      total={p.total}
                    />
                    <p className="text-sm">
                      {EXAM.exercisesDone(p.submitted, p.total)}
                      {p.submitted > 0 && (
                        <span className="font-bold text-sage">
                          {" "}
                          · {EXAM.partScore(percentScore(p.score, p.maxScore))}
                        </span>
                      )}
                    </p>
                    <Link
                      href={ROUTES.workbookPart(workbook.lesson, part.id)}
                      className={`pill mt-auto self-start ${p.submitted === p.total ? "bg-surface" : "bg-primary"}`}
                    >
                      {p.submitted === 0 ? EXAM.startPart : EXAM.openWorkbook}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      }}
    </ExamGate>
  );
}
