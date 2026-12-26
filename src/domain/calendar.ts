// Weekly calendar: days run Monday to Sunday in the class time zone, no hours.
import { APP_TIME_ZONE, APP_UTC_OFFSET, DAYS_PER_WEEK } from "@/constants/app";
import type { IsoDate, IsoMonth } from "./types";

const isoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day of a moment in Vietnam, whatever the device's time zone. */
export function dayOf(moment: Date | string): IsoDate {
  return isoDay.format(new Date(moment));
}

export function addDays(day: IsoDate, days: number): IsoDate {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, day.length);
}

/** The seven days (Monday first) of the week that contains `day`. */
export function weekOf(day: IsoDate): IsoDate[] {
  const sundayFirst = new Date(`${day}T00:00:00Z`).getUTCDay();
  const sinceMonday = (sundayFirst + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  return Array.from({ length: DAYS_PER_WEEK }, (_, i) => addDays(day, i - sinceMonday));
}

/** The moment a calendar day begins in Vietnam, for timestamp range filters. */
export function startOfDay(day: IsoDate): string {
  return `${day}T00:00:00${APP_UTC_OFFSET}`;
}

/** "2026-12-26" -> "26/12" */
export function dayMonth(day: IsoDate): string {
  const [, month, date] = day.split("-");
  return `${date}/${month}`;
}

/** "2026-12-26" -> "2026-12" */
export function monthOf(day: IsoDate): IsoMonth {
  return day.slice(0, "YYYY-MM".length);
}

export function addMonths(month: IsoMonth, months: number): IsoMonth {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return monthOf(date.toISOString());
}

/** Every Monday-to-Sunday week that touches the month. */
export function weeksOfMonth(month: IsoMonth): IsoDate[][] {
  const weeks = [weekOf(`${month}-01`)];
  for (;;) {
    const monday = addDays(weeks[weeks.length - 1][0], DAYS_PER_WEEK);
    if (monthOf(monday) !== month) return weeks;
    weeks.push(weekOf(monday));
  }
}

/** The month a week belongs to: the one holding most of its days. */
export function monthOfWeek(days: readonly IsoDate[]): IsoMonth {
  return monthOf(days[Math.floor(days.length / 2)]);
}

export interface DeadlineSearch {
  from: IsoDate;
  /** Null = no end: look as far ahead as needed. */
  to: IsoDate | null;
  /** Take the first deadline in the range, or the last one. */
  pick: "first" | "last";
}

/** Where to look for "the" deadline of a class: the next one, or the last one of a past week. */
export function nearestDeadlineSearch(days: readonly IsoDate[], today: IsoDate): DeadlineSearch {
  const first = days[0];
  const last = days[days.length - 1];
  if (last < today) return { from: first, to: last, pick: "last" };
  return { from: first > today ? first : today, to: null, pick: "first" };
}

/** Homework is due at the class's next session: the first one taught after `day`. */
export function nextSessionDay(
  sessions: readonly { classId: string; teachDate: IsoDate }[],
  classId: string,
  day: IsoDate,
): IsoDate | null {
  const later = sessions.filter((s) => s.classId === classId && s.teachDate > day).map((s) => s.teachDate);
  return later.sort()[0] ?? null;
}

export type DeadlineTone = "complete" | "overdue" | "due";

/** Everyone submitted wins; otherwise late once the deadline has passed. */
export function deadlineTone(
  homework: { dueAt: string; recipients: number; submitted: number },
  now: Date,
): DeadlineTone {
  if (homework.recipients > 0 && homework.submitted >= homework.recipients) return "complete";
  return new Date(homework.dueAt).getTime() < now.getTime() ? "overdue" : "due";
}
