"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BellRing } from "lucide-react";
import { useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { PORTAL } from "@/constants/labels.vi";
import { loadAllStudents, type CalendarWeek } from "@/lib/teacher-calendar";
import { ReminderMessage, WorkStats, WorkTable } from "./StudentWork";

/** Every student of every class together, each with the homework that is due next. */
export function AllStudentsPanel({ week }: { week: CalendarWeek }) {
  const [reminding, setReminding] = useState(false);
  const { classes, nearest } = week;
  const { data: students } = useQuery({
    queryKey: ["calendar", "students", nearest.map((n) => n.homework.id)],
    queryFn: () => loadAllStudents(classes, nearest),
    placeholderData: keepPreviousData,
  });
  if (!students) return <Loading compact />;

  const current = students.flatMap((s) => (s.current ? [s.current] : []));
  const missing = current.filter((c) => c.student.work.status !== "submitted");
  const reminders = nearest.map(({ homework }) => ({
    homework,
    missing: missing.filter((c) => c.homework.id === homework.id).map((c) => c.student),
  }));

  return (
    <section
      aria-label={PORTAL.allStudents}
      className="panel space-y-4 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-head text-fluid-h2">{PORTAL.allStudents}</h2>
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
      {reminding && missing.length > 0 && <ReminderMessage items={reminders} />}
      {students.length === 0 ? (
        <p>{PORTAL.noStudents}</p>
      ) : (
        <>
          <WorkStats
            works={current.map((c) => c.student.work)}
            studentCount={students.length}
          />
          <WorkTable
            rows={students.map((s) => ({
              id: s.id,
              name: s.name,
              level: s.level,
              current: s.current && { title: s.current.homework.title, student: s.current.student },
            }))}
          />
        </>
      )}
    </section>
  );
}
