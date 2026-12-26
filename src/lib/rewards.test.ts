import { describe, expect, it } from "vitest";
import { addDays } from "@/domain/calendar";
import type { Streak, StudyDay } from "@/domain/rewards";
import { RewardsSummarySchema } from "@/domain/rewards-api";
import { openApp, restreak, rewardSubmission, type RewardStore } from "./rewards";

const TODAY = "2026-12-26";

function memoryStore(last: string, length: number) {
  const days = new Map<string, StudyDay>();
  for (let i = 0; i < length; i++) days.set(addDays(last, -i), { day: addDays(last, -i), restoredOn: null });
  const paid = new Map<string, number>();
  const saved: { streak: Streak | null } = { streak: null };
  const store: RewardStore = {
    loadDays: async () => [...days.values()],
    addDays: async (list) => {
      for (const d of list) if (!days.has(d.day)) days.set(d.day, d);
    },
    saveStreak: async (streak) => {
      saved.streak = streak;
    },
    pay: async (entry) => {
      if (paid.has(entry.sourceKey)) return false;
      paid.set(entry.sourceKey, entry.reason === "milestone" ? entry.bonus : entry.baseAmount * entry.multiplier);
      return true;
    },
    balance: async () => [...paid.values()].reduce((a, b) => a + b, 0),
  };
  return { store, saved };
}

describe("openApp", () => {
  it("extends the streak and pays a milestone only once", async () => {
    const { store, saved } = memoryStore("2026-12-25", 6);
    const first = await openApp(store, TODAY);
    expect(first).toMatchObject({ streakDays: 7, coins: 50, milestone: { days: 7, bonus: 50 }, restorable: null });
    expect(RewardsSummarySchema.parse(first)).toEqual(first);
    expect(await openApp(store, TODAY)).toMatchObject({ streakDays: 7, coins: 50, milestone: null });
    expect(saved.streak).toEqual({ days: 7, startedOn: "2026-12-20", lastDay: TODAY });
  });
  it("starts at 1 for a new student", async () => {
    const { store } = memoryStore(TODAY, 0);
    expect(await openApp(store, TODAY)).toMatchObject({ streakDays: 1, multiplier: 1, coins: 0, restreaksLeft: 4 });
  });
});

describe("restreak", () => {
  it("brings the streak back, uses the chances and can reach a milestone", async () => {
    const { store } = memoryStore("2026-12-23", 13);
    expect(await openApp(store, TODAY)).toMatchObject({ streakDays: 1, restorable: { streakDays: 13 } });
    expect(await restreak(store, TODAY)).toMatchObject({
      streakDays: 14,
      multiplier: 2,
      restreaksLeft: 2,
      restorable: null,
      milestone: { days: 14, bonus: 100 },
    });
    // A second tap uses nothing more.
    expect(await restreak(store, TODAY)).toMatchObject({ streakDays: 14, restreaksLeft: 2, milestone: null });
  });
  it("changes nothing when the gap is too long", async () => {
    const { store } = memoryStore("2026-12-15", 10);
    expect(await restreak(store, TODAY)).toMatchObject({ streakDays: 1, restreaksLeft: 4 });
  });
});

describe("rewardSubmission", () => {
  const work = { sourceKey: "exercise:a", classId: "c", score: 9, maxScore: 10, onTime: true };
  it("pays an exercise once, with the multiplier of the day", async () => {
    const { store } = memoryStore(TODAY, 14);
    expect(await rewardSubmission(store, work, TODAY)).toMatchObject({ multiplier: 2, total: 40 });
    expect(await rewardSubmission(store, work, TODAY)).toBeNull();
    expect(await store.balance()).toBe(40);
  });
  it("counts the day when a page stayed open past midnight", async () => {
    const { store, saved } = memoryStore("2026-12-25", 3);
    await rewardSubmission(store, work, TODAY);
    expect(saved.streak?.days).toBe(4);
  });
});
