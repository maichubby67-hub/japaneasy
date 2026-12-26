"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { FriendImage } from "@/components/lms/Friends";
import { REWARDS } from "@/constants/labels.vi";
import { isFriendName } from "@/constants/friends";
import { leaderboardQuery, type Period } from "@/lib/student-rewards";
import { Coin } from "./Coin";
import { StreakFlower } from "./StreakFlower";

const PERIODS: readonly Period[] = ["week", "month"];
const ROW_REM = 3.25;

/** Classmates by the coins earned this week or month, before streak multipliers. */
export function Leaderboard({ classId, studentId }: { classId: string; studentId: string }) {
  const [period, setPeriod] = useState<Period>("week");
  const { data: rows = [] } = useQuery({
    ...leaderboardQuery(classId, period),
    placeholderData: keepPreviousData,
  });
  const place = new Map(rows.map((r, i) => [r.student_id, i]));
  // The order of the elements never changes, only their place, so rows slide.
  const stable = [...rows].sort((a, b) => a.student_id.localeCompare(b.student_id));

  return (
    <section
      aria-label={REWARDS.leaderboard}
      className="panel space-y-3 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Trophy
            aria-hidden
            size={22}
          />
          {REWARDS.leaderboard}
        </h2>
        <div className="flex gap-1 rounded-full bg-[color:var(--petal)] p-1">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === period}
              className="min-h-9 cursor-pointer rounded-full border-[1.5px] border-transparent px-3.5 text-sm font-semibold aria-pressed:border-[color:var(--pick-line)] aria-pressed:bg-[color:var(--pick)]"
              onClick={() => setPeriod(p)}
            >
              {REWARDS.periods[p]}
            </button>
          ))}
        </div>
      </div>
      <ol
        className="relative"
        style={{ height: `${rows.length * ROW_REM}rem` }}
      >
        {stable.map((r) => (
          <li
            key={r.student_id}
            data-me={r.student_id === studentId}
            className="rank-row grid grid-cols-[2rem_2rem_minmax(0,1fr)_auto_4.25rem] items-center gap-2 rounded-xl px-2"
            style={{ "--row": place.get(r.student_id), height: `${ROW_REM}rem` } as CSSProperties}
          >
            <span
              className="rank-number"
              data-rank={r.rank}
            >
              {r.rank}
            </span>
            {isFriendName(r.avatar) ? (
              <FriendImage
                name={r.avatar}
                className="size-8 object-contain"
              />
            ) : (
              <span />
            )}
            <span className="truncate">{r.full_name}</span>
            <span className="flex items-center gap-1">
              <StreakFlower
                streakDays={r.streak_days}
                size={20}
              />
              {r.streak_days}
            </span>
            <strong className="flex items-center justify-end gap-1.5">
              <Coin size="1.25rem" />
              {REWARDS.number(r.coins)}
            </strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
