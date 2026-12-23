"use client";

import { BookOpen, CheckCircle2, FileText } from "lucide-react";
import Link from "next/link";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { EXAMS } from "@/data/exams";
import { WORKBOOKS } from "@/data/workbooks";
import { latestResult } from "@/domain/exams";
import { lessonProgress } from "@/domain/workbook";
import { Ribbon } from "../Ribbon";
import { ExamGate } from "./ExamGate";
import { ProgressBar } from "./ProgressBar";

export function ExamList() {
  return (
    <ExamGate>
      {({ username, results }) => (
        <>
          <section>
            <Ribbon n={1}>{EXAM.workbooksTitle}</Ribbon>
            <p className="mb-4">{EXAM.workbooksIntro}</p>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {WORKBOOKS.map((wb) => {
                const lesson = lessonProgress(wb, (id) => latestResult(results, username, id));
                return (
                  <li
                    key={wb.id}
                    className="sticker flex flex-col gap-3 p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="flex items-center gap-2 font-head text-2xl font-bold">
                        <BookOpen aria-hidden />
                        {wb.title}
                      </h2>
                      <Link
                        href={ROUTES.workbook(wb.id)}
                        className="pill shrink-0 bg-primary"
                      >
                        {EXAM.openWorkbook}
                      </Link>
                    </div>
                    <ProgressBar
                      value={lesson.submitted}
                      total={lesson.total}
                    />
                    <p className="text-sm">
                      {EXAM.partCount(wb.parts.length)} · {EXAM.exercisesDone(lesson.submitted, lesson.total)}
                      {lesson.score !== null && (
                        <span className="font-bold text-sage"> · {EXAM.lessonScore(lesson.score)}</span>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
          <section>
            <Ribbon n={2}>{EXAM.examsTitle}</Ribbon>
            <p className="mb-4">{EXAM.listIntro}</p>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {EXAMS.map((exam) => {
                const last = latestResult(results, username, exam.id);
                return (
                  <li
                    key={exam.id}
                    className="sticker flex items-center justify-between gap-3 p-5"
                  >
                    <div className="min-w-0">
                      <h2 className="flex items-center gap-2 font-head text-2xl font-bold">
                        <FileText aria-hidden />
                        {exam.title}
                      </h2>
                      <p className="text-sm font-bold opacity-80">
                        {EXAM.questionCount(exam.questions.length)}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-sm">
                        {last ? (
                          <>
                            <CheckCircle2
                              aria-hidden
                              size={16}
                            />
                            {EXAM.lastScore(last.score, last.maxScore)}
        </>
                      ) : (
                        EXAM.notTaken
                      )}
                    </p>
                  </div>
                  <Link
                    href={ROUTES.exam(exam.id)}
                    className={`pill shrink-0 ${last ? "bg-surface" : "bg-primary"}`}
                  >
                    {last ? EXAM.retake : EXAM.start}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        </>
      )}
    </ExamGate>
  );
}
