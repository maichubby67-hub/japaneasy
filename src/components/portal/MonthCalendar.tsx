"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { PORTAL } from "@/constants/labels.vi";
import { addMonths, dayMonth, monthOf, monthOfWeek, weeksOfMonth } from "@/domain/calendar";
import type { IsoDate } from "@/domain/types";
import { loadDayMarks, type DayMark } from "@/lib/teacher-calendar";

const DOT: Record<DayMark, string> = {
  session: "bg-[color:var(--dot-session)]",
  deadline: "bg-[color:var(--dot-deadline)]",
};

interface Props {
  /** The week on screen, Monday first. */
  days: IsoDate[];
  today: IsoDate;
  onPickWeek: (day: IsoDate) => void;
}

/** Small month calendar: arrows change the month, a row shows that week. */
export function MonthCalendar({ days, today, onPickWeek }: Props) {
  const [month, setMonth] = useState(monthOfWeek(days));
  const weeks = weeksOfMonth(month);
  const first = weeks[0][0];
  const last = weeks[weeks.length - 1][days.length - 1];
  const { data: marks } = useQuery({
    queryKey: ["calendar", "month", month],
    queryFn: () => loadDayMarks(first, last),
  });
  const [year, monthNumber] = month.split("-").map(Number);

  return (
    <section
      aria-label={PORTAL.pickWeek}
      className="planner-note pb-3"
    >
      <div className="planner-month flex items-center justify-between">
        <button
          type="button"
          aria-label={PORTAL.previousMonth}
          className="planner-arrow"
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <ChevronLeft
            aria-hidden
            size={18}
          />
        </button>
        <h2
          aria-live="polite"
          className="planner-hand font-bold"
        >
          {PORTAL.monthTitle(monthNumber, year)}
        </h2>
        <button
          type="button"
          aria-label={PORTAL.nextMonth}
          className="planner-arrow"
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <ChevronRight
            aria-hidden
            size={18}
          />
        </button>
      </div>
      <div className="px-2.5">
        <div
          aria-hidden
          className="grid grid-cols-7 py-1.5 text-center text-xs font-bold text-muted"
        >
          {PORTAL.weekdaysShort.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        {weeks.map((week) => (
          <button
            key={week[0]}
            type="button"
            aria-pressed={week[0] === days[0]}
            aria-label={PORTAL.weekLabel(dayMonth(week[0]), dayMonth(week[week.length - 1]))}
            className="planner-week"
            onClick={() => onPickWeek(week[0])}
          >
            {week.map((day) => {
              const mark = marks?.get(day);
              return (
                <span
                  key={day}
                  className={`relative ${monthOf(day) === month ? "" : "opacity-45"} ${
                    day === today ? "underline decoration-[3px] underline-offset-[3px]" : ""
                  }`}
                >
                  {Number(day.slice(-2))}
                  {mark && <span className={`planner-dot ${DOT[mark]}`} />}
                </span>
              );
            })}
          </button>
        ))}
      </div>
    </section>
  );
}
