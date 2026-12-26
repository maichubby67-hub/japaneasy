"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { LMS, REWARDS } from "@/constants/labels.vi";
import { rewardsQuery, spendRestreaks } from "@/lib/student-rewards";

/** Saves the streak: one chance for each missed day. */
export function RestreakButton({ missedDays }: { missedDays: number }) {
  const queryClient = useQueryClient();
  const restreak = useMutation({
    mutationFn: async () => {
      const summary = await spendRestreaks();
      if (!summary) throw new Error("restreak failed");
      return summary;
    },
    onSuccess: async (summary) => {
      // The calendar and the board first, so that nothing on screen shows the old streak.
      await queryClient.invalidateQueries({ queryKey: rewardsQuery.queryKey, predicate: (q) => q.queryKey.length > 1 });
      queryClient.setQueryData(rewardsQuery.queryKey, summary);
    },
  });
  return (
    <>
      <button
        type="button"
        disabled={restreak.isPending}
        className="pill bg-primary"
        onClick={() => restreak.mutate()}
      >
        <RotateCcw
          aria-hidden
          size={18}
        />
        {REWARDS.restreakUse(missedDays)}
      </button>
      {restreak.isError && (
        <p
          role="alert"
          className="w-full text-center"
        >
          {LMS.errorGeneric}
        </p>
      )}
    </>
  );
}
