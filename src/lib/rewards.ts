import { findRestorable, milestonesFor, restreaksLeft, streakEndingOn, tierFor, type Streak, type StudyDay } from "@/domain/rewards";
import type { RewardsSummary } from "@/domain/rewards-api";
import type { IsoDate } from "@/domain/types";

/** What the reward rules need from the database, for one student. */
export interface RewardStore {
  loadDays(): Promise<StudyDay[]>;
  /** Days already stored are left as they are. */
  addDays(days: StudyDay[]): Promise<void>;
  saveStreak(streak: Streak): Promise<void>;
  /** False when this source key was already paid. */
  payMilestone(entry: { sourceKey: string; bonus: number; earnedOn: IsoDate }): Promise<boolean>;
  balance(): Promise<number>;
}

async function settle(store: RewardStore, today: IsoDate): Promise<RewardsSummary> {
  const history = await store.loadDays();
  const streak = streakEndingOn(history, today);
  if (!streak) throw new Error("today is not recorded");
  await store.saveStreak(streak);
  let milestone: RewardsSummary["milestone"] = null;
  for (const m of milestonesFor(streak)) {
    const paid = await store.payMilestone({ sourceKey: m.sourceKey, bonus: m.bonus, earnedOn: today });
    if (paid) milestone = { days: m.days, bonus: m.bonus };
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

/** The app was opened. Safe to call many times a day and from several devices. */
export async function openApp(store: RewardStore, today: IsoDate): Promise<RewardsSummary> {
  await store.addDays([{ day: today, restoredOn: null }]);
  return settle(store, today);
}

/** Save the days missed just before today; does nothing if there are none to save. */
export async function restreak(store: RewardStore, today: IsoDate): Promise<RewardsSummary> {
  await store.addDays([{ day: today, restoredOn: null }]);
  const restorable = findRestorable(await store.loadDays(), today);
  if (restorable) await store.addDays(restorable.missedDays.map((day) => ({ day, restoredOn: today })));
  return settle(store, today);
}
