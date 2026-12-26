import {
  findRestorable,
  milestonesFor,
  restreaksLeft,
  streakEndingOn,
  submissionReward,
  tierFor,
  type Streak,
  type StudyDay,
} from "@/domain/rewards";
import type { CoinReward, RewardsSummary } from "@/domain/rewards-api";
import type { IsoDate } from "@/domain/types";

/** One line of the coin ledger. */
export type CoinEntry = { sourceKey: string; earnedOn: IsoDate } & (
  | { reason: "milestone"; bonus: number }
  | { reason: "submission"; classId: string; baseAmount: number; multiplier: number }
);

/** What the reward rules need from the database, for one student. */
export interface RewardStore {
  loadDays(): Promise<StudyDay[]>;
  /** Days already stored are left as they are. */
  addDays(days: StudyDay[]): Promise<void>;
  saveStreak(streak: Streak): Promise<void>;
  /** False when this source key was already paid. */
  pay(entry: CoinEntry): Promise<boolean>;
  balance(): Promise<number>;
}

async function currentStreak(store: RewardStore, today: IsoDate): Promise<{ history: StudyDay[]; streak: Streak }> {
  const history = await store.loadDays();
  const streak = streakEndingOn(history, today);
  if (!streak) throw new Error("today is not recorded");
  await store.saveStreak(streak);
  return { history, streak };
}

async function settle(store: RewardStore, today: IsoDate): Promise<RewardsSummary> {
  const { history, streak } = await currentStreak(store, today);
  let milestone: RewardsSummary["milestone"] = null;
  for (const { days, bonus, sourceKey } of milestonesFor(streak)) {
    const paid = await store.pay({ reason: "milestone", sourceKey, bonus, earnedOn: today });
    if (paid) milestone = { days, bonus };
  }
  return {
    streakDays: streak.days,
    multiplier: tierFor(streak.days).multiplier,
    coins: await store.balance(),
    restreaksLeft: restreaksLeft(history, today),
    restorable: findRestorable(history, today),
    milestone,
  };
}

const visit = (store: RewardStore, today: IsoDate) => store.addDays([{ day: today, restoredOn: null }]);

/** The app was opened. Safe to call many times a day and from several devices. */
export async function openApp(store: RewardStore, today: IsoDate): Promise<RewardsSummary> {
  await visit(store, today);
  return settle(store, today);
}

/** Save the days missed just before today; does nothing if there are none to save. */
export async function restreak(store: RewardStore, today: IsoDate): Promise<RewardsSummary> {
  await visit(store, today);
  const restorable = findRestorable(await store.loadDays(), today);
  if (restorable) await store.addDays(restorable.missedDays.map((day) => ({ day, restoredOn: today })));
  return settle(store, today);
}

export interface Submission {
  /** Names the exercise, so the same one is never paid twice. */
  sourceKey: string;
  classId: string;
  score: number;
  maxScore: number;
  onTime: boolean;
}

/** Coins for a submitted exercise; null when it was paid before. */
export async function rewardSubmission(
  store: RewardStore,
  { sourceKey, classId, ...work }: Submission,
  today: IsoDate,
): Promise<CoinReward | null> {
  // A page left open past midnight submits on a day without a visit yet.
  await visit(store, today);
  const { streak } = await currentStreak(store, today);
  const reward = submissionReward({ ...work, streakDays: streak.days });
  const paid = await store.pay({
    reason: "submission",
    sourceKey,
    classId,
    baseAmount: reward.submitted + reward.accurate + reward.onTime,
    multiplier: reward.multiplier,
    earnedOn: today,
  });
  return paid ? reward : null;
}
