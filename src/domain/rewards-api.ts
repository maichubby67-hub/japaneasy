// Contract between the browser and the `rewards` Edge Function (src/domain/rewards-api.ts).
import { z } from "zod";

export const RewardsRequestSchema = z.discriminatedUnion("action", [
  /** The app was opened: marks today, pays a milestone once, returns the summary. */
  z.object({ action: z.literal("open") }),
  /** Use one chance per day missed just before today. The server works out which days. */
  z.object({ action: z.literal("restreak") }),
]);
export type RewardsRequest = z.infer<typeof RewardsRequestSchema>;

/** Returned by both actions. */
export const RewardsSummarySchema = z.object({
  streakDays: z.number().int().positive(),
  multiplier: z.number().int().positive(),
  coins: z.number().int().nonnegative(),
  restreaksLeft: z.number().int().nonnegative(),
  /** Set while the days missed just before today can still be saved. */
  restorable: z
    .object({ streakDays: z.number().int().positive(), missedDays: z.array(z.iso.date()).min(1) })
    .nullable(),
  /** Set only on the call that earned it. */
  milestone: z.object({ days: z.number().int(), bonus: z.number().int() }).nullable(),
});
export type RewardsSummary = z.infer<typeof RewardsSummarySchema>;

/** Added to the homework submit response; null when this exercise was already paid. */
export const CoinRewardSchema = z.object({
  submitted: z.number().int(),
  accurate: z.number().int(),
  onTime: z.number().int(),
  multiplier: z.number().int(),
  total: z.number().int(),
});
export type CoinReward = z.infer<typeof CoinRewardSchema>;
