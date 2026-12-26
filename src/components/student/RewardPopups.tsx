"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { REWARDS } from "@/constants/labels.vi";
import { RESTREAKS_PER_MONTH } from "@/constants/rewards";
import { dayMonth, dayOf } from "@/domain/calendar";
import { tierFor } from "@/domain/rewards";
import { restreakSkipped, rewardsQuery, skipRestreak } from "@/lib/student-rewards";
import { CoinSum, GoOnButton } from "./CoinRewardDialog";
import { Modal } from "./Modal";
import { RestreakButton } from "./RestreakButton";
import { StreakHero } from "./StreakHero";

/** What a student meets on the first visit of the day: a streak to save, or a milestone reached. */
export function RewardPopups() {
  const { data: summary } = useQuery(rewardsQuery);
  const [skipped, setSkipped] = useState(false);
  /** The milestone already seen, so the next one still shows. */
  const [seen, setSeen] = useState<number | null>(null);
  if (!summary) return null;
  const { restorable, milestone, restreaksLeft } = summary;
  const today = dayOf(new Date());

  if (restorable && !skipped && !restreakSkipped(today)) {
    const skip = () => {
      skipRestreak(today);
      setSkipped(true);
    };
    return (
      <Modal
        label={REWARDS.restreakUse(restorable.missedDays.length)}
        onClose={skip}
      >
        <div className="space-y-4">
          <StreakHero streakDays={restorable.streakDays} />
          <div className="flex flex-wrap justify-center gap-2">
            {restorable.missedDays.map((day) => (
              <span
                key={day}
                className="rounded-xl border-[1.5px] border-dashed border-[color:var(--line-strong)] bg-[color:var(--petal)] px-4 py-2 font-semibold"
              >
                {dayMonth(day)}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              className="pill bg-surface"
              onClick={skip}
            >
              {REWARDS.restreakSkip}
            </button>
            <RestreakButton missedDays={restorable.missedDays.length} />
          </div>
          <p className="text-center text-sm text-muted">
            {REWARDS.restreaksLeftLabel(restreaksLeft, RESTREAKS_PER_MONTH)}
          </p>
        </div>
      </Modal>
    );
  }
  if (milestone && milestone.days !== seen) {
    const close = () => setSeen(milestone.days);
    return (
      <Modal
        label={REWARDS.received}
        onClose={close}
      >
        <div className="space-y-4 text-center">
          <StreakHero
            streakDays={summary.streakDays}
            bloom
          />
          <p className="mx-auto w-fit rounded-full bg-[color:var(--pick)] px-4 py-1 font-bold">
            {REWARDS.milestone(REWARDS.tiers[milestone.days], tierFor(milestone.days).multiplier)}
          </p>
          <CoinSum coins={milestone.bonus} />
          <GoOnButton onClick={close} />
        </div>
      </Modal>
    );
  }
  return null;
}
