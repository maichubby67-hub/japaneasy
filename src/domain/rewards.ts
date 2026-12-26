import {
  ACCURATE_MIN_RATIO,
  COINS_ACCURATE,
  COINS_ON_TIME,
  COINS_SUBMITTED,
  RESTREAKS_PER_MONTH,
  STREAK_TIERS,
  type StreakTier,
} from "@/constants/rewards";
import type { CoinReward } from "./rewards-api";
import type { IsoDate } from "./types";

/** A day the app was opened, or (restoredOn set) a missed day saved by a restreak. */
export interface StudyDay {
  day: IsoDate;
  restoredOn: IsoDate | null;
}
export interface Streak {
  /** Opened days only: a restored day keeps the streak without adding to it. */
  days: number;
  startedOn: IsoDate;
  lastDay: IsoDate;
}
export interface Restorable {
  /** Length of the streak that would come back, today not included. */
  streakDays: number;
  /** Oldest first; each one costs one chance. */
  missedDays: IsoDate[];
}

const ISO_MONTH_LENGTH = "YYYY-MM".length;

/** Calendar date in a time zone, whatever the clock of the server. */
export function isoDateIn(timeZone: string, at: Date): IsoDate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function addDays(date: IsoDate, count: number): IsoDate {
  const [year, month, day] = date.split("-").map(Number);
  // UTC in and out, so daylight saving time cannot shift the date.
  return new Date(Date.UTC(year, month - 1, day + count)).toISOString().slice(0, date.length);
}

/** The unbroken run that ends on `lastDay`; null if the app was not opened that day. */
export function streakEndingOn(history: StudyDay[], lastDay: IsoDate): Streak | null {
  const byDay = new Map(history.map((d) => [d.day, d]));
  if (byDay.get(lastDay)?.restoredOn !== null) return null;
  let days = 0;
  let startedOn = lastDay;
  for (let day = lastDay, entry = byDay.get(day); entry; day = addDays(day, -1), entry = byDay.get(day)) {
    if (entry.restoredOn !== null) continue;
    days += 1;
    startedOn = day;
  }
  return { days, startedOn, lastDay };
}

/** Chances left this calendar month; unused ones do not carry over. */
export function restreaksLeft(history: StudyDay[], today: IsoDate): number {
  const month = today.slice(0, ISO_MONTH_LENGTH);
  const used = history.filter((d) => d.restoredOn?.startsWith(month)).length;
  return Math.max(0, RESTREAKS_PER_MONTH - used);
}

/**
 * The gap just before today, if the student came back today and has a chance
 * for every missed day. Tomorrow the same gap can no longer be saved.
 */
export function findRestorable(history: StudyDay[], today: IsoDate): Restorable | null {
  const known = new Set(history.map((d) => d.day));
  if (!known.has(today)) return null;
  const chances = restreaksLeft(history, today);
  const missedDays: IsoDate[] = [];
  let day = addDays(today, -1);
  while (!known.has(day)) {
    missedDays.unshift(day);
    if (missedDays.length > chances) return null;
    day = addDays(day, -1);
  }
  const previous = streakEndingOn(history, day);
  return missedDays.length > 0 && previous ? { streakDays: previous.days, missedDays } : null;
}

export function tierFor(streakDays: number): StreakTier {
  return STREAK_TIERS.findLast((t) => streakDays >= t.days) ?? STREAK_TIERS[0];
}

/** Every milestone a streak has passed; the ledger pays each source key once. */
export function milestonesFor(streak: Streak): (StreakTier & { sourceKey: string })[] {
  return STREAK_TIERS.filter((t) => t.bonus > 0 && streak.days >= t.days).map((t) => ({
    ...t,
    sourceKey: `milestone:${t.days}:${streak.startedOn}`,
  }));
}

/** Coins for the first submission of an exercise. */
export function submissionReward(input: {
  score: number;
  maxScore: number;
  onTime: boolean;
  streakDays: number;
}): CoinReward {
  const isAccurate = input.maxScore > 0 && input.score / input.maxScore >= ACCURATE_MIN_RATIO;
  const submitted = COINS_SUBMITTED;
  const accurate = isAccurate ? COINS_ACCURATE : 0;
  const onTime = input.onTime ? COINS_ON_TIME : 0;
  const { multiplier } = tierFor(input.streakDays);
  return { submitted, accurate, onTime, multiplier, total: (submitted + accurate + onTime) * multiplier };
}
