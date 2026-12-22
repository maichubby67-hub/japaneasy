"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { latestResult } from "@/domain/exams";
import {
  lessonScore,
  partItems,
  partResultId,
  percentScore,
  type Workbook,
} from "@/domain/workbook";
import { Ribbon } from "../Ribbon";
import { ExamGate } from "./ExamGate";

/** The parts of one lesson's homework with each part's latest score. */
export function WorkbookOverview({ workbook }: { workbook: Workbook }) {
  return (
    <ExamGate>
      {({ username, results }) => {
        const latest = workbook.parts.map((part) =>
          latestResult(results, username, partResultId(workbook, part)),
        );
        const done = latest.filter((r) => r !== undefined);
        return (
          <section>
            <Ribbon n={1}>{workbook.title}</Ribbon>
            <p className="mb-4 font-bold">
              {done.length === workbook.parts.length
                ? EXAM.lessonScore(
                    lessonScore(
                      done.map((r) => percentScore(r.score, r.maxScore)),
                    ),
                  )
                : EXAM.partsDone(done.length, workbook.parts.length)}
            </p>
            <ul className="space-y-4">
              {workbook.parts.map((part, i) => {
                const last = latest[i];
                return (
                  <li
                    key={part.id}
                    className="sticker flex items-center justify-between gap-3 p-5"
                  >
                    <div className="min-w-0">
                      <h2 className="font-head text-2xl font-bold">
                        {part.title}
                      </h2>
                      <p className="text-sm font-bold">
                        {EXAM.questionCount(partItems(part).length)}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-sm">
                        {last ? (
                          <>
                            <CheckCircle2 aria-hidden size={16} />
                            {EXAM.partScore(
                              percentScore(last.score, last.maxScore),
                            )}{" "}
                            · {EXAM.lastBoxes(last.score, last.maxScore)}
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
            <Link href={ROUTES.exams} className="pill mt-4 bg-surface">
              {EXAM.backToList}
            </Link>
          </section>
        );
      }}
    </ExamGate>
  );
}
