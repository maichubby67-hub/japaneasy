"use client";

import { useQuery } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { PORTAL, REWARDS, STUDENT } from "@/constants/labels.vi";
import { STREAK_TIERS } from "@/constants/rewards";
import { dayOf } from "@/domain/calendar";
import { courseQuery } from "@/lib/student-course";
import { rewardsQuery } from "@/lib/student-rewards";
import type { Profile } from "@/lib/viewer";
import { Coin } from "./Coin";
import { CoinRules } from "./CoinRules";
import { StreakFlower } from "./StreakFlower";
import { StreakHistory } from "./StreakHistory";

const FULL_FLOWER_DAYS = STREAK_TIERS[STREAK_TIERS.length - 1].days;
const CHIP =
  "flex min-h-10 items-center gap-1.5 rounded-xl border-[1.5px] border-transparent px-3 font-bold whitespace-nowrap";

/** In the top bar: course progress, coins, streak and level. */
export function StudentStatus({ profile }: { profile: Profile }) {
  const today = dayOf(new Date());
  const [open, setOpen] = useState<"coins" | "streak" | null>(null);
  const { data: course } = useQuery(courseQuery(profile.class_id, today));
  const { data: summary } = useQuery(rewardsQuery);
  const close = () => setOpen(null);

  return (
    <div className="flex min-w-0 items-center gap-3 md:gap-4">
      {course && (
        <div
          title={STUDENT.courseProgress}
          className="flex min-w-0 flex-1 items-center gap-4 text-sm font-bold whitespace-nowrap md:gap-5"
        >
          <span>{STUDENT.lessonsDone(course.progress.done, course.progress.total)}</span>
          <div
            role="progressbar"
            aria-label={STUDENT.courseProgress}
            aria-valuemin={0}
            aria-valuemax={course.progress.total}
            aria-valuenow={course.progress.done}
            className="course-track"
            style={{ "--done": `${course.progress.percent}%` } as CSSProperties}
          >
            <span className="course-track-fill" />
            <StreakFlower
              streakDays={FULL_FLOWER_DAYS}
              size={34}
            />
          </div>
          <span className="max-md:hidden">{PORTAL.percent(course.progress.percent)}</span>
        </div>
      )}
      <div className="ml-auto flex items-center gap-1.5 md:gap-2">
        {summary && (
          <>
            <button
              type="button"
              aria-label={`${REWARDS.myCoins}: ${REWARDS.number(summary.coins)}`}
              title={REWARDS.myCoins}
              className={`${CHIP} cursor-pointer bg-surface hover:border-[color:var(--line-strong)]`}
              onClick={() => setOpen("coins")}
            >
              <Coin size="1.5rem" />
              {REWARDS.number(summary.coins)}
            </button>
            <button
              type="button"
              aria-label={`${REWARDS.history}: ${summary.streakDays}`}
              title={REWARDS.history}
              className={`${CHIP} cursor-pointer bg-primary hover:border-[color:var(--line-strong)]`}
              onClick={() => setOpen("streak")}
            >
              <StreakFlower
                streakDays={summary.streakDays}
                size={26}
              />
              {summary.streakDays}
            </button>
          </>
        )}
        {course && (
          <span
            title={STUDENT.level}
            className={`${CHIP} bg-accent max-md:hidden`}
          >
            {course.level}
          </span>
        )}
      </div>
      {open === "coins" && summary && (
        <CoinRules
          summary={summary}
          onClose={close}
        />
      )}
      {open === "streak" && summary && (
        <StreakHistory
          studentId={profile.id}
          summary={summary}
          today={today}
          onClose={close}
        />
      )}
    </div>
  );
}
