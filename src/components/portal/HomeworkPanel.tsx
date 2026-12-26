"use client";

import { useQuery } from "@tanstack/react-query";
import { BellRing } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { PORTAL } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { dayMonth, dayOf, deadlineTone } from "@/domain/calendar";
import { formatDateTime } from "@/lib/format";
import { loadHomeworkProgress, type CalendarHomework } from "@/lib/teacher-calendar";
import { ReminderMessage, WorkStats, WorkTable } from "./StudentWork";

const TONE_CHIP = {
  due: "bg-[color:var(--event-due)]",
  complete: "bg-[color:var(--event-complete)]",
  overdue: "bg-[color:var(--event-overdue)]",
} as const;

/** Progress of one homework: totals, then every student who received it. */
export function HomeworkPanel({ homework, onShowAll }: { homework: CalendarHomework; onShowAll: () => void }) {
  const [reminding, setReminding] = useState(false);
  const { data } = useQuery({
    queryKey: ["calendar", "homework", homework.id],
    queryFn: () => loadHomeworkProgress(homework),
  });
  if (!data) return <Loading compact />;

  const { linkedSession, students } = data;
  const missing = students.filter((s) => s.work.status !== "submitted");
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
          <button
            type="button"
            className="pill bg-surface text-sm"
            onClick={onShowAll}
          >
            {PORTAL.allStudents}
          </button>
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
      {reminding && missing.length > 0 && <ReminderMessage items={[{ homework, missing }]} />}
      <WorkStats
        works={students.map((s) => s.work)}
        studentCount={students.length}
      />
      {students.length === 0 ? (
        <p>{PORTAL.noRecipients}</p>
      ) : (
        <WorkTable
          rows={students.map((student) => ({
            id: student.id,
            name: student.name,
            level: homework.levels,
            current: { title: homework.title, student },
          }))}
        />
      )}
    </section>
  );
}
