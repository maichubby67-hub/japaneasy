import { describe, expect, it } from "vitest";
import { readIcsEvents } from "./ics";

const feed = (...events: string[]) =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Google Inc//Google Calendar 70.9054//EN",
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Ho_Chi_Minh",
    "BEGIN:STANDARD",
    "TZOFFSETFROM:+0700",
    "TZOFFSETTO:+0700",
    "TZNAME:GMT+7",
    "DTSTART:19700101T000000",
    "END:STANDARD",
    "END:VTIMEZONE",
    ...events.map((e) => `BEGIN:VEVENT\r\n${e.trim().split(/\s*\n\s*/u).join("\r\n")}\r\nEND:VEVENT`),
    "END:VCALENDAR",
  ].join("\r\n");

describe("readIcsEvents", () => {
  it("places single events on their day in Vietnam", () => {
    const ics = feed(
      `UID:1
       DTSTART:20261222T180000Z
       SUMMARY:N4 Bài 26 Buổi 1`,
      `UID:2
       DTSTART;VALUE=DATE:20261224
       SUMMARY:N4 Bài 26 Buổi 2`,
    );
    // 18:00 UTC is already the next morning in Vietnam.
    expect(readIcsEvents(ics, "2027-01-31")).toEqual([
      { title: "N4 Bài 26 Buổi 1", day: "2026-12-23" },
      { title: "N4 Bài 26 Buổi 2", day: "2026-12-24" },
    ]);
  });

  it("expands a weekly event with a deleted, a moved, a renamed and a cancelled occurrence", () => {
    const ics = feed(
      `UID:w
       DTSTART;TZID=Asia/Ho_Chi_Minh:20261201T193000
       RRULE:FREQ=WEEKLY;BYDAY=TU,TH
       EXDATE;TZID=Asia/Ho_Chi_Minh:20261203T193000
       SUMMARY:N4`,
      `UID:w
       RECURRENCE-ID;TZID=Asia/Ho_Chi_Minh:20261208T193000
       DTSTART;TZID=Asia/Ho_Chi_Minh:20261209T193000
       SUMMARY:N4 Bài 27`,
      `UID:w
       RECURRENCE-ID;TZID=Asia/Ho_Chi_Minh:20261210T193000
       DTSTART;TZID=Asia/Ho_Chi_Minh:20261210T193000
       STATUS:CANCELLED
       SUMMARY:N4`,
    );
    expect(readIcsEvents(ics, "2026-12-15")).toEqual([
      { title: "N4", day: "2026-12-01" },
      { title: "N4 Bài 27", day: "2026-12-09" },
      { title: "N4", day: "2026-12-15" },
    ]);
  });
});
