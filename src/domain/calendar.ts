// Weekly calendar: days run Monday to Sunday in the class time zone, no hours.
import { APP_TIME_ZONE, APP_UTC_OFFSET, DAYS_PER_WEEK } from "@/constants/app";
import type { IsoDate } from "./types";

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

export type DeadlineTone = "complete" | "overdue" | "due";

/** Everyone submitted wins; otherwise late once the deadline has passed. */
export function deadlineTone(
  homework: { dueAt: string; recipients: number; submitted: number },
  now: Date,
): DeadlineTone {
  if (homework.recipients > 0 && homework.submitted >= homework.recipients) return "complete";
  return new Date(homework.dueAt).getTime() < now.getTime() ? "overdue" : "due";
}
