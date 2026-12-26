"use client";

import { useQuery } from "@tanstack/react-query";
import { REWARDS } from "@/constants/labels.vi";
import type { CoinReward } from "@/domain/rewards-api";
import { rewardsQuery } from "@/lib/student-rewards";
import { Coin } from "./Coin";
import { ACCURATE_LABEL, CoinLine } from "./CoinRules";
import { Modal } from "./Modal";
import { StreakHero } from "./StreakHero";

/** Coins just earned for a submission, line by line. */
export function CoinRewardDialog({ reward, onClose }: { reward: CoinReward; onClose: () => void }) {
  const { data: summary } = useQuery(rewardsQuery);
  const lines = [
    { label: REWARDS.submitted, coins: reward.submitted },
    { label: ACCURATE_LABEL, coins: reward.accurate },
    { label: REWARDS.onTime, coins: reward.onTime },
  ];
  return (
    <Modal
      label={REWARDS.received}
      onClose={onClose}
    >
      <div className="space-y-3">
        {summary && (
          <StreakHero
            streakDays={summary.streakDays}
            bloom
          />
        )}
        <CoinSum coins={reward.total} />
        <ul>
          {lines.map((l) => (
            l.coins > 0 && (
              <CoinLine
                key={l.label}
                label={l.label}
                value={REWARDS.plus(l.coins)}
              />
            )
          ))}
          <CoinLine
            label={REWARDS.multiplier}
            value={REWARDS.times(reward.multiplier)}
          />
        </ul>
        <GoOnButton onClick={onClose} />
      </div>
    </Modal>
  );
}

export function CoinSum({ coins }: { coins: number }) {
  return (
    <p className="flex items-center justify-center gap-2.5 text-4xl font-bold">
      <Coin size="2.625rem" />
      {REWARDS.plus(coins)}
    </p>
  );
}

export function GoOnButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="pill mx-auto flex min-w-36 justify-center bg-primary"
      onClick={onClick}
    >
      {REWARDS.goOn}
    </button>
  );
}
