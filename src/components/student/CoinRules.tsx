import { PERCENT } from "@/constants/app";
import { REWARDS } from "@/constants/labels.vi";
import { ACCURATE_MIN_RATIO, COINS_ACCURATE, COINS_ON_TIME, COINS_SUBMITTED, STREAK_TIERS } from "@/constants/rewards";
import { tierFor } from "@/domain/rewards";
import type { RewardsSummary } from "@/domain/rewards-api";
import { Coin } from "./Coin";
import { Modal } from "./Modal";
import { StreakFlower } from "./StreakFlower";

export const ACCURATE_LABEL = REWARDS.accurate(ACCURATE_MIN_RATIO * PERCENT);

/** One line of a coin list: what for on the left, how much on the right. */
export function CoinLine({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-center justify-between gap-3 border-b-[1.5px] border-[color:var(--line)] py-2.5 font-semibold">
      {label}
      <strong>{value}</strong>
    </li>
  );
}

/** The balance and how coins are earned; the student's current tier is highlighted. */
export function CoinRules({ summary, onClose }: { summary: RewardsSummary; onClose: () => void }) {
  const current = tierFor(summary.streakDays);
  return (
    <Modal
      label={REWARDS.myCoins}
      onClose={onClose}
    >
      <p className="flex items-center justify-center gap-2.5 text-4xl font-bold">
        <Coin size="2.625rem" />
        {REWARDS.number(summary.coins)}
      </p>
      <ul className="mt-3">
        <CoinLine
          label={REWARDS.submitted}
          value={REWARDS.plus(COINS_SUBMITTED)}
        />
        <CoinLine
          label={ACCURATE_LABEL}
          value={REWARDS.plus(COINS_ACCURATE)}
        />
        <CoinLine
          label={REWARDS.onTime}
          value={REWARDS.plus(COINS_ON_TIME)}
        />
      </ul>
      <ul className="mt-4 font-semibold">
        {STREAK_TIERS.map((t) => (
          <li
            key={t.days}
            aria-current={t === current || undefined}
            className="grid grid-cols-[1fr_4rem_4.5rem] items-center border-b-[1.5px] border-[color:var(--line)] px-2.5 py-2 aria-[current=true]:rounded-xl aria-[current=true]:bg-[color:var(--pick)]"
          >
            <span className="flex items-center gap-2.5">
              <StreakFlower
                streakDays={t.days}
                size={28}
              />
              {REWARDS.tiers[t.days]}
            </span>
            <span>{REWARDS.times(t.multiplier)}</span>
            <span className="text-right">{t.bonus > 0 && REWARDS.plus(t.bonus)}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
