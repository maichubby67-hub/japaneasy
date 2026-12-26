// Streak and coin rules approved by the owner (2026-12-26). Changing a number
// here affects new rewards only: earned coins stay in the ledger.

/** Coins for the first submission of an exercise, before the streak multiplier. */
export const COINS_SUBMITTED = 10;
export const COINS_ACCURATE = 5;
export const COINS_ON_TIME = 5;
/** Share of correct answers that earns COINS_ACCURATE. */
export const ACCURATE_MIN_RATIO = 0.8;

export const RESTREAKS_PER_MONTH = 4;

export interface StreakTier {
  /** Streak length that unlocks the tier. */
  days: number;
  multiplier: number;
  /** Paid once per streak when the tier is reached. */
  bonus: number;
}
/** Shortest first; the first tier applies from day one. */
export const STREAK_TIERS: readonly StreakTier[] = [
  { days: 0, multiplier: 1, bonus: 0 },
  { days: 7, multiplier: 1, bonus: 50 },
  { days: 14, multiplier: 2, bonus: 100 },
  { days: 30, multiplier: 4, bonus: 200 },
  { days: 60, multiplier: 8, bonus: 400 },
];

/** How long a loaded streak and coin count is shown before asking again. */
export const REWARDS_FRESH_MS = 10 * 60 * 1000;
export const RESTREAK_SKIPPED_STORAGE_KEY = "japaneasy.restreak.skipped";
