"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { PORTAL, REWARDS } from "@/constants/labels.vi";
import { RESTREAKS_PER_MONTH } from "@/constants/rewards";
import { addMonths, monthOf, weeksOfMonth } from "@/domain/calendar";
import { dayMarks } from "@/domain/rewards";
import type { RewardsSummary } from "@/domain/rewards-api";
import type { IsoDate } from "@/domain/types";
import { studyDaysQuery } from "@/lib/student-rewards";
import { Modal } from "./Modal";
import { RestreakButton } from "./RestreakButton";
import { StreakHero } from "./StreakHero";
import { StudyDayCell } from "./StudyDayCell";

interface Props {
  studentId: string;
  summary: RewardsSummary;
  today: IsoDate;
  onClose: () => void;
}

/** Month by month: which days the app was opened, missed or saved. */
export function StreakHistory({ studentId, summary, today, onClose }: Props) {
  const { data: days = [] } = useQuery(studyDaysQuery(studentId));
  const [month, setMonth] = useState(monthOf(today));
  const markOf = dayMarks(days, today);
  const [year, monthNumber] = month.split("-").map(Number);
  const firstMonth = monthOf(days[0]?.day ?? today);

  const arrow = (step: -1 | 1, disabled: boolean) => {
    const Icon = step < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={step < 0 ? PORTAL.previousMonth : PORTAL.nextMonth}
        disabled={disabled}
        className="grid size-11 place-items-center rounded-full enabled:hover:bg-stripe disabled:opacity-25"
        onClick={() => setMonth(addMonths(month, step))}
      >
        <Icon aria-hidden />
      </button>
    );
  };

  return (
    <Modal
      label={REWARDS.history}
      onClose={onClose}
    >
      <div className="space-y-4">
        <StreakHero streakDays={summary.streakDays} />
        <div className="rounded-2xl border-[1.5px] border-[color:var(--line-strong)] p-3">
          <div className="flex items-center justify-between">
            {arrow(-1, month <= firstMonth)}
            <h2
              aria-live="polite"
              className="text-lg font-bold"
            >
              {PORTAL.monthTitle(monthNumber, year)}
            </h2>
            {arrow(1, month >= monthOf(today))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {PORTAL.weekdaysShort.map((name) => (
              <span
                key={name}
                className="py-1 text-sm font-semibold text-muted"
              >
                {name}
              </span>
            ))}
            {weeksOfMonth(month)
              .flat()
              .map((day) =>
                monthOf(day) === month ? (
                  <StudyDayCell
                    key={day}
                    day={day}
                    mark={markOf(day)}
                    today={today}
                  />
                ) : (
                  <span key={day} />
                ),
              )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold">
          {(["studied", "missed", "restored"] as const).map((mark) => (
            <span
              key={mark}
              className="flex items-center gap-2"
            >
              <span
                aria-hidden
                className="study-day w-5.5 [--day-height:1.375rem]"
                data-mark={mark}
              />
              {REWARDS.marks[mark]}
            </span>
          ))}
          <span
            title={REWARDS.restreaksLeftLabel(summary.restreaksLeft, RESTREAKS_PER_MONTH)}
            className="ml-auto flex items-center gap-1.5 rounded-full bg-[color:var(--restored)] px-3 py-1 text-base"
          >
            <RotateCcw
              aria-hidden
              size={18}
            />
            {REWARDS.restreaksLeft(summary.restreaksLeft, RESTREAKS_PER_MONTH)}
          </span>
        </div>
        {summary.restorable && (
          <div className="flex justify-center">
            <RestreakButton missedDays={summary.restorable.missedDays.length} />
          </div>
        )}
      </div>
    </Modal>
  );
}
