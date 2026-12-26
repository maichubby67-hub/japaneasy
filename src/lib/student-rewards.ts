import { queryOptions } from "@tanstack/react-query";
import { RESTREAK_SKIPPED_STORAGE_KEY, REWARDS_FRESH_MS } from "@/constants/rewards";
import type { StudyDay } from "@/domain/rewards";
import { RewardsSummarySchema, type RewardsRequest, type RewardsSummary } from "@/domain/rewards-api";
import type { IsoDate } from "@/domain/types";
import { getSupabase } from "@/lib/supabase/client";
import { callFunction } from "@/lib/supabase/functions";

const REWARDS_FUNCTION = "rewards";

/** Null when rewards cannot be reached: the pages then show without them. */
async function callRewards(action: RewardsRequest["action"]): Promise<RewardsSummary | null> {
  const response = await callFunction<unknown>(REWARDS_FUNCTION, { action } satisfies RewardsRequest);
  return response.ok ? (RewardsSummarySchema.safeParse(response.data).data ?? null) : null;
}

export const spendRestreaks = () => callRewards("restreak");

/** Asking counts as opening the app, so a tab left open overnight asks again when it is used. */
export const rewardsQuery = queryOptions({
  queryKey: ["rewards"],
  queryFn: () => callRewards("open"),
  staleTime: REWARDS_FRESH_MS,
  refetchOnWindowFocus: true,
});

export const studyDaysQuery = (studentId: string) =>
  queryOptions({
    queryKey: ["rewards", "days"],
    queryFn: async (): Promise<StudyDay[]> => {
      const { data } = await getSupabase()
        .from("study_days")
        .select("day, restored_on")
        .eq("student_id", studentId)
        .order("day")
        .throwOnError();
      return data.map((d) => ({ day: d.day, restoredOn: d.restored_on }));
    },
  });

export type Period = "week" | "month";

export const leaderboardQuery = (classId: string, period: Period) =>
  queryOptions({
    queryKey: ["rewards", "leaderboard", classId, period],
    queryFn: async () => {
      const { data } = await getSupabase()
        .rpc("class_leaderboard", { p_class: classId, p_period: period })
        .throwOnError();
      return data;
    },
  });

/** "Start over" was chosen today: do not ask again on every page (the history dialog still offers it). */
export const restreakSkipped = (today: IsoDate) => localStorage.getItem(RESTREAK_SKIPPED_STORAGE_KEY) === today;
export const skipRestreak = (today: IsoDate) => localStorage.setItem(RESTREAK_SKIPPED_STORAGE_KEY, today);
