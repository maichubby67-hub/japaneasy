"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { latestResult } from "@/domain/exams";
import { partQuestions, partResultId, type Workbook } from "@/domain/workbook";
import { Ribbon } from "../Ribbon";
import { ExamGate } from "./ExamGate";

/** The parts of one lesson's homework with each part's latest score. */
export function WorkbookOverview({ workbook }: { workbook: Workbook }) {
  return (
    <ExamGate>
      {({ username, results }) => (
        <section>
          <Ribbon n={1}>{workbook.title}</Ribbon>
          <ul className="space-y-4">
            {workbook.parts.map((part) => {
              const last = latestResult(results, username, partResultId(workbook, part));
              return (
                <li
                  key={part.id}
                  className="sticker flex items-center justify-between gap-3 p-5"
                >
                  <div className="min-w-0">
                    <h2
                      lang="ja"
                      className="font-head text-2xl font-bold"
                    >
                      {part.title}
                    </h2>
                    {part.source && <p className="text-sm opacity-80">{part.source}</p>}
                    <p className="text-sm font-bold">
                      {EXAM.questionCount(partQuestions(part).length)}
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
                    href={ROUTES.workbookPart(workbook.id, part.id)}
                    className={`pill shrink-0 ${last ? "bg-surface" : "bg-primary"}`}
                  >
                    {last ? EXAM.retake : EXAM.startPart}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={ROUTES.exams}
            className="pill mt-4 bg-surface"
          >
            {EXAM.backToList}
          </Link>
        </section>
      )}
    </ExamGate>
  );
}
