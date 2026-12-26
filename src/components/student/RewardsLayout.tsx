"use client";

import { useQuery } from "@tanstack/react-query";
import { dayOf } from "@/domain/calendar";
import { rewardsQuery } from "@/lib/student-rewards";
import type { Profile } from "@/lib/viewer";
import { Leaderboard } from "./Leaderboard";
import { StreakCard } from "./StreakCard";

/** The page with the streak and the class ranking beside it; the page alone while rewards are unavailable. */
export function RewardsLayout({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const { data: summary } = useQuery(rewardsQuery);
  if (!summary) return children;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="min-w-0 max-lg:order-2">{children}</div>
      <div className="contents lg:grid lg:gap-5">
        <div className="min-w-0 max-lg:order-1">
          <StreakCard
            studentId={profile.id}
            summary={summary}
            today={dayOf(new Date())}
          />
        </div>
        {profile.class_id && (
          <div className="min-w-0 max-lg:order-3">
            <Leaderboard
              classId={profile.class_id}
              studentId={profile.id}
            />
          </div>
        )}
      </div>
    </div>
  );
}
