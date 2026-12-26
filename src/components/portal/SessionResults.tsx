"use client";

import { ChevronRight } from "lucide-react";
import { Fragment, useState } from "react";
import { JaText } from "@/components/exams/JaText";
import { PORTAL, SESSION_PROGRESS } from "@/constants/labels.vi";
import { dayMonth } from "@/domain/calendar";
import { averageScore, completionPercent, summarizeWork, workAccuracyPercent } from "@/domain/progress";
import { hardQuestions, topicsToReview } from "@/domain/session-report";
import type { SessionProgress, SessionStudent } from "@/lib/session-reports";
import { percentOrNA, ProgressPair, ProgressPairLegend } from "./ProgressPair";
import { StudentAnswers } from "./StudentAnswers";
import { StatGrid, STATUS_CHIP } from "./StudentWork";

/** Results of one teaching session: totals, what to review, then every student. */
export function SessionResults({ session }: { session: SessionProgress }) {
  const { homework, students, isFinal } = session;
  const works = students.map((s) => s.work);
  const summary = summarizeWork(works);
  const score = averageScore(works);
  const { stats } = SESSION_PROGRESS;
  return (
    <section
      aria-label={PORTAL.sessionDay(dayMonth(session.teachDate))}
      className="panel space-y-4 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-head text-fluid-h2">
            {SESSION_PROGRESS.sessionTitle(session.level, session.lesson, session.sessionNo)}
          </h2>
          <p className="text-muted">{session.content}</p>
        </div>
        {homework.length > 0 && (
          <span
            className={`chip ${isFinal ? "bg-[color:var(--event-complete)]" : "bg-[color:var(--event-due)]"}`}
          >
            {isFinal ? SESSION_PROGRESS.frozen : SESSION_PROGRESS.open}
          </span>
        )}
      </div>
      {homework.length === 0 ? (
        <p>{SESSION_PROGRESS.noHomework}</p>
      ) : (
        <>
          <StatGrid
            stats={[
              { label: stats.students, value: students.length },
              { label: stats.finished, value: summary.submitted },
              { label: stats.unfinished, value: summary.missing },
              { label: stats.completion, value: PORTAL.percent(summary.completionPercent) },
              { label: stats.accuracy, value: percentOrNA(summary.accuracyPercent) },
              { label: stats.score, value: score === null ? PORTAL.notAvailable : SESSION_PROGRESS.score(score) },
            ]}
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(18rem,100%),1fr))] items-start gap-4">
            <ReviewList
              title={SESSION_PROGRESS.hard}
              rows={hardQuestions(homework).map((q) => ({
                id: q.id,
                text: q.label,
                value: SESSION_PROGRESS.wrongStudents(q.wrongStudents),
              }))}
            />
            <ReviewList
              title={SESSION_PROGRESS.review}
              rows={topicsToReview(homework).map((t) => ({
                id: t.topic,
                text: t.topic,
                value: PORTAL.percent(t.accuracy),
              }))}
            />
          </div>
          <StudentTable
            students={students}
            homeworkIds={homework.map((h) => h.id)}
          />
        </>
      )}
    </section>
  );
}

/** Left out when there is nothing to list. */
function ReviewList({ title, rows }: { title: string; rows: { id: string; text: string; value: string }[] }) {
  if (rows.length === 0) return null;
  return (
    <div className="rounded-2xl bg-stripe px-4 py-3">
      <h3 className="font-bold">{title}</h3>
      <ul>
        {rows.map((r) => (
          <li
            key={r.id}
            className="flex items-baseline justify-between gap-3 border-t border-[color:var(--line)] py-1.5 first:border-t-0"
          >
            <JaText
              text={r.text}
              className="min-w-0"
            />
            <strong className="shrink-0">{r.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StudentTable({ students, homeworkIds }: { students: SessionStudent[]; homeworkIds: string[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { columns } = SESSION_PROGRESS;
  if (students.length === 0) return <p>{PORTAL.noRecipients}</p>;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{SESSION_PROGRESS.students}</h3>
        <ProgressPairLegend />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left">
          <thead className="text-sm text-muted">
            <tr>
              <th className="py-2 pr-3">{columns.student}</th>
              <th className="w-1/4 py-2 pr-4">{columns.progress}</th>
              <th className="py-2 pr-3">{columns.completion}</th>
              <th className="py-2 pr-3">{columns.accuracy}</th>
              <th className="py-2 pr-3">{columns.wrong}</th>
              <th className="py-2">{columns.status}</th>
            </tr>
          </thead>
          <tbody>
            {students.map(({ id, name, work, late }) => {
              const isOpen = id === openId;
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
                    <td className="py-1.5 pr-4">
                      <ProgressPair work={work} />
                    </td>
                    <td className="py-1.5 pr-3">{PORTAL.percent(completionPercent(work))}</td>
                    <td className="py-1.5 pr-3">{percentOrNA(workAccuracyPercent(work))}</td>
                    <td className="py-1.5 pr-3">
                      {work.correct === null ? PORTAL.notAvailable : work.answered - work.correct}
                    </td>
                    <td className="py-1.5">
                      <span className={`chip ${late ? "bg-[color:var(--event-due)]" : STATUS_CHIP[work.status]}`}>
                        {late ? SESSION_PROGRESS.late : PORTAL.workStatus[work.status]}
                      </span>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td
                        colSpan={Object.keys(columns).length}
                        className="pb-3"
                      >
                        <StudentAnswers
                          studentId={id}
                          homeworkIds={homeworkIds}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
