// Reads an iCal feed into plain events, one per occurrence of a repeating event.
import ICAL from "ical.js";
import { CALENDAR_MAX_REPEATS } from "@/constants/app";
import { dayOf } from "@/domain/calendar";
import type { CalendarEvent } from "@/domain/calendar-sync";
import type { IsoDate } from "@/domain/types";

const CANCELLED = "CANCELLED";

/** All-day events have no time zone; the others are placed on their day in Vietnam. */
function dayOfTime(time: ICAL.Time): IsoDate {
  return time.isDate ? time.toString() : dayOf(time.toJSDate());
}

/** Events up to and including `lastDay`. Moved and deleted occurrences are respected. */
export function readIcsEvents(ics: string, lastDay: IsoDate): CalendarEvent[] {
  const calendar = new ICAL.Component(ICAL.parse(ics));
  for (const zone of calendar.getAllSubcomponents("vtimezone")) ICAL.TimezoneService.register(zone);

  const all = calendar
    .getAllSubcomponents("vevent")
    .filter((c) => c.getFirstPropertyValue("status") !== CANCELLED)
    .map((c) => new ICAL.Event(c));
  const events = all.filter((e) => !e.isRecurrenceException());
  const uids = new Set(events.map((e) => e.uid));
  // An exception whose series is not in the feed stands on its own.
  const orphans = all.filter((e) => e.isRecurrenceException() && !uids.has(e.uid));
  // Only "this occurrence" can be cancelled on its own; its exception was filtered out above.
  const cancelled = new Set(
    calendar
      .getAllSubcomponents("vevent")
      .filter((c) => c.getFirstPropertyValue("status") === CANCELLED && c.hasProperty("recurrence-id"))
      .map((c) => `${String(c.getFirstPropertyValue("uid"))}/${String(c.getFirstPropertyValue("recurrence-id"))}`),
  );

  const found: CalendarEvent[] = [];
  const add = (title: string | null, start: ICAL.Time) => {
    const day = dayOfTime(start);
    if (day <= lastDay) found.push({ title: title ?? "", day });
  };
  for (const event of [...events, ...orphans]) {
    if (!event.isRecurring()) {
      add(event.summary, event.startDate);
      continue;
    }
    const repeats = event.iterator();
    for (let i = 0; i < CALENDAR_MAX_REPEATS; i += 1) {
      const next = repeats.next();
      if (!next || dayOfTime(next) > lastDay) break;
      if (cancelled.has(`${event.uid}/${next.toString()}`)) continue;
      const { item, startDate } = event.getOccurrenceDetails(next);
      add(item.summary, startDate);
    }
  }
  return found;
}
