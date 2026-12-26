"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PORTAL, REWARDS } from "@/constants/labels.vi";
import { STREAK_TIERS } from "@/constants/rewards";
import { weekOf } from "@/domain/calendar";
import { dayMarks } from "@/domain/rewards";
import type { RewardsSummary } from "@/domain/rewards-api";
import type { IsoDate } from "@/domain/types";
import { studyDaysQuery } from "@/lib/student-rewards";
import { StreakFlower } from "./StreakFlower";
import { StreakHistory } from "./StreakHistory";
import { StreakUnit } from "./StreakHero";
import { StudyDayCell } from "./StudyDayCell";

interface Props {
  studentId: string;
  summary: RewardsSummary;
  today: IsoDate;
}

/** Streak, this week and the next milestones; a tap opens the study history. */
export function StreakCard({ studentId, summary, today }: Props) {
  const [open, setOpen] = useState(false);
  const { data: days = [] } = useQuery(studyDaysQuery(studentId));
  const markOf = dayMarks(days, today);
  const milestones = STREAK_TIERS.filter((t) => t.bonus > 0);

  return (
    <>
      <button
        type="button"
        aria-label={REWARDS.history}
        className="panel grid w-full cursor-pointer gap-4 p-5 text-left hover:border-[color:var(--line-strong)]"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-4">
          <StreakFlower
            streakDays={summary.streakDays}
            size={64}
          />
          <strong className="text-5xl leading-none">{summary.streakDays}</strong>
          <StreakUnit />
          <strong className="ml-auto rounded-xl bg-[color:var(--pick)] px-3.5 py-1 text-2xl">
            {REWARDS.times(summary.multiplier)}
          </strong>
        </span>
        <span className="grid grid-cols-7 gap-1.5 text-center text-sm font-semibold">
          {weekOf(today).map((day, i) => (
            <span
              key={day}
              className="grid gap-1"
            >
              {PORTAL.weekdaysShort[i]}
              <StudyDayCell
                day={day}
                mark={markOf(day)}
                today={today}
              />
            </span>
          ))}
        </span>
        <span className="streak-steps grid grid-cols-4 text-center text-sm font-semibold">
          {milestones.map((t) => (
            <span
              key={t.days}
              className="streak-step"
              data-reached={summary.streakDays >= t.days}
            >
              <span className="streak-step-dot text-base font-bold">{REWARDS.times(t.multiplier)}</span>
              {REWARDS.tiers[t.days]}
            </span>
          ))}
        </span>
      </button>
      {open && (
        <StreakHistory
          studentId={studentId}
          summary={summary}
          today={today}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
