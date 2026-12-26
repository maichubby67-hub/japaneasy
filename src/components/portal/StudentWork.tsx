"use client";

import { Copy } from "lucide-react";
import { useState } from "react";
import { PORTAL } from "@/constants/labels.vi";
import {
  completionPercent,
  summarizeWork,
  workAccuracyPercent,
  type WorkProgress,
  type WorkStatus,
} from "@/domain/progress";
import { formatDateTime } from "@/lib/format";
import type { CalendarHomework, StudentWork } from "@/lib/teacher-calendar";
import { percentOrNA, ProgressPair, ProgressPairLegend } from "./ProgressPair";

export const STATUS_CHIP: Record<WorkStatus, string> = {
  submitted: "bg-[color:var(--event-complete)]",
  working: "bg-[color:var(--event-due)]",
  not_started: "bg-[color:var(--event-overdue)]",
};

/** Six totals over the listed students. `studentCount` also counts those with nothing due. */
export function WorkStats({ works, studentCount }: { works: WorkProgress[]; studentCount: number }) {
  const summary = summarizeWork(works);
  const stats = [
    { label: PORTAL.stats.assigned, value: studentCount },
    { label: PORTAL.stats.submitted, value: summary.submitted },
    { label: PORTAL.stats.missing, value: summary.missing },
    { label: PORTAL.stats.submittedPercent, value: PORTAL.percent(summary.submittedPercent) },
    { label: PORTAL.stats.completion, value: PORTAL.percent(summary.completionPercent) },
    { label: PORTAL.stats.accuracy, value: percentOrNA(summary.accuracyPercent) },
  ];
  return <StatGrid stats={stats} />;
}

export function StatGrid({ stats }: { stats: { label: string; value: React.ReactNode }[] }) {
  return (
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
  );
}

/** Ready-made reminder to paste into the class chat (students have no email here). */
export function ReminderMessage({ items }: { items: { homework: CalendarHomework; missing: StudentWork[] }[] }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const message = items
    .filter((i) => i.missing.length > 0)
    .map(({ homework, missing }) =>
      PORTAL.remindMessage(missing.map((s) => s.name).join(", "), homework.title, formatDateTime(homework.dueAt)),
    )
    .join("\n\n");
  return (
    <div className="space-y-2 rounded-2xl bg-stripe p-4">
      <p className="select-all whitespace-pre-line">{message}</p>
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

export interface WorkRow {
  id: string;
  name: string;
  level: string;
  /** Null when nothing is due for this student. */
  current: { title: string; student: StudentWork } | null;
}

/** One line per student: which homework, how far, how correct. */
export function WorkTable({ rows }: { rows: WorkRow[] }) {
  const { columns } = PORTAL;
  return (
    <>
      <div className="flex justify-end">
        <ProgressPairLegend />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] text-left">
          <thead className="text-sm text-muted">
            <tr>
              <th className="py-2 pr-3">{columns.student}</th>
              <th className="py-2 pr-3">{columns.level}</th>
              <th className="py-2 pr-3">{columns.homework}</th>
              <th className="py-2 pr-3">{columns.status}</th>
              <th className="w-1/5 py-2 pr-4">{columns.progress}</th>
              <th className="py-2 pr-3">{columns.completion}</th>
              <th className="py-2 pr-3">{columns.accuracy}</th>
              <th className="py-2">{columns.submittedAt}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, name, level, current }) => (
              <tr
                key={id}
                className="border-t border-ink"
              >
                <td className="py-2.5 pr-3 font-bold">{name}</td>
                <td className="py-2.5 pr-3">{level}</td>
                {current ? (
                  <WorkCells
                    title={current.title}
                    student={current.student}
                  />
                ) : (
                  <td
                    colSpan={Object.keys(columns).length - 2}
                    className="py-2.5 text-muted"
                  >
                    {PORTAL.noDeadlines}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function WorkCells({ title, student: { work, submittedAt } }: { title: string; student: StudentWork }) {
  return (
    <>
      <td className="py-2.5 pr-3">{title}</td>
      <td className="py-2.5 pr-3">
        <span className={`chip ${STATUS_CHIP[work.status]}`}>{PORTAL.workStatus[work.status]}</span>
      </td>
      <td className="py-2.5 pr-4">
        <ProgressPair work={work} />
      </td>
      <td className="py-2.5 pr-3">{PORTAL.percent(completionPercent(work))}</td>
      <td className="py-2.5 pr-3">{percentOrNA(workAccuracyPercent(work))}</td>
      <td className="py-2.5">{submittedAt ? formatDateTime(submittedAt) : PORTAL.stats.missing}</td>
    </>
  );
}
