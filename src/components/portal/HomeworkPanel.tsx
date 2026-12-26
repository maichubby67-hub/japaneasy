"use client";

import { useQuery } from "@tanstack/react-query";
import { BellRing, Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { PORTAL } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { dayMonth, dayOf, deadlineTone } from "@/domain/calendar";
import { completionPercent, summarizeWork, workAccuracyPercent, type WorkStatus } from "@/domain/progress";
import { formatDateTime } from "@/lib/format";
import { loadHomeworkProgress, type CalendarHomework, type StudentWork } from "@/lib/teacher-calendar";
import { percentOrNA, ProgressPair, ProgressPairLegend } from "./ProgressPair";

const TONE_CHIP = {
  due: "bg-[color:var(--event-due)]",
  complete: "bg-[color:var(--event-complete)]",
  overdue: "bg-[color:var(--event-overdue)]",
} as const;
const STATUS_CHIP: Record<WorkStatus, string> = {
  submitted: "bg-[color:var(--event-complete)]",
  working: "bg-[color:var(--event-due)]",
  not_started: "bg-[color:var(--event-overdue)]",
};

/** Ready-made reminder to paste into the class chat (students have no email here). */
function ReminderMessage({ homework, missing }: { homework: CalendarHomework; missing: StudentWork[] }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const message = PORTAL.remindMessage(
    missing.map((s) => s.name).join(", "),
    homework.title,
    formatDateTime(homework.dueAt),
  );
  return (
    <div className="space-y-2 rounded-2xl bg-stripe p-4">
      <p className="font-bold">{PORTAL.remindTitle}</p>
      <p className="select-all">{message}</p>
      <button
        type="button"
        className="pill bg-surface text-sm"
        onClick={() =>
          navigator.clipboard.writeText(message).then(
            () => setCopyState("copied"),
            () => setCopyState("failed"),
          )
        }
      >
        <Copy
          aria-hidden
          size={16}
        />
        {copyState === "copied" ? PORTAL.copied : PORTAL.copy}
      </button>
      {copyState === "failed" && <p role="alert">{PORTAL.copyFailed}</p>}
    </div>
  );
}

/** Progress of one homework: totals, then every student who received it. */
export function HomeworkPanel({ homework }: { homework: CalendarHomework }) {
  const [reminding, setReminding] = useState(false);
  const { data } = useQuery({
    queryKey: ["calendar", "homework", homework.id],
    queryFn: () => loadHomeworkProgress(homework),
  });
  if (!data) return <Loading />;

  const { linkedSession, students } = data;
  const summary = summarizeWork(students.map((s) => s.work));
  const missing = students.filter((s) => s.work.status !== "submitted");
  const stats = [
    { label: PORTAL.stats.assigned, value: summary.assigned },
    { label: PORTAL.stats.submitted, value: summary.submitted },
    { label: PORTAL.stats.missing, value: summary.missing },
    { label: PORTAL.stats.submittedPercent, value: PORTAL.percent(summary.submittedPercent) },
    { label: PORTAL.stats.completion, value: PORTAL.percent(summary.completionPercent) },
    { label: PORTAL.stats.accuracy, value: percentOrNA(summary.accuracyPercent) },
  ];
  const meta = [
    PORTAL.homeworkMeta(homework.audience, dayMonth(dayOf(homework.assignedAt))),
    linkedSession && PORTAL.linkedTo(linkedSession.lesson, linkedSession.sessionNo),
  ];

  return (
    <section
      aria-label={PORTAL.deadlineOf(homework.title)}
      className="panel space-y-4 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <span className={`chip ${TONE_CHIP[deadlineTone(homework, new Date())]}`}>
            {PORTAL.deadlineDay(formatDateTime(homework.dueAt))}
          </span>
          <h2 className="font-head text-fluid-h2">{homework.title}</h2>
          <p className="text-sm text-muted">{meta.filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={ROUTES.teacherAssignment(homework.id)}
            className="pill bg-surface text-sm"
          >
            {PORTAL.openAssignment}
          </Link>
          {missing.length > 0 && (
            <button
              type="button"
              aria-expanded={reminding}
              className="pill bg-primary text-sm"
              onClick={() => setReminding((open) => !open)}
            >
              <BellRing
                aria-hidden
                size={16}
              />
              {PORTAL.remind(missing.length)}
            </button>
          )}
        </div>
      </div>
      {reminding && missing.length > 0 && (
        <ReminderMessage
          homework={homework}
          missing={missing}
        />
      )}

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col-reverse rounded-2xl bg-stripe px-4 py-2.5"
          >
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="text-2xl font-bold">{s.value}</dd>
          </div>
        ))}
      </dl>

      {students.length === 0 ? (
        <p>{PORTAL.noRecipients}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">{PORTAL.perStudent}</h3>
            <ProgressPairLegend />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left">
              <thead className="text-sm text-muted">
                <tr>
                  <th className="py-2 pr-3">{PORTAL.columns.student}</th>
                  <th className="py-2 pr-3">{PORTAL.columns.status}</th>
                  <th className="w-1/3 py-2 pr-4">{PORTAL.columns.progress}</th>
                  <th className="py-2 pr-3">{PORTAL.columns.completion}</th>
                  <th className="py-2 pr-3">{PORTAL.columns.accuracy}</th>
                  <th className="py-2">{PORTAL.columns.submittedAt}</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr
                    key={s.id}
                    className="border-t border-ink"
                  >
                    <td className="py-2.5 pr-3 font-bold">{s.name}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`chip ${STATUS_CHIP[s.work.status]}`}>{PORTAL.workStatus[s.work.status]}</span>
                    </td>
                    <td className="py-2.5 pr-4">
                      <ProgressPair work={s.work} />
                    </td>
                    <td className="py-2.5 pr-3">{PORTAL.percent(completionPercent(s.work))}</td>
                    <td className="py-2.5 pr-3">{percentOrNA(workAccuracyPercent(s.work))}</td>
                    <td className="py-2.5">
                      {s.submittedAt ? formatDateTime(s.submittedAt) : PORTAL.stats.missing}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
