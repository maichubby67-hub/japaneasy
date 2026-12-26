import { describe, expect, it } from "vitest";
import { numberSessions, parseEventTitle, planSync, type StoredSession, type SyncClass } from "./calendar-sync";

describe("parseEventTitle", () => {
  it.each([
    ["N4 Bài 26 Buổi 1", { level: "N4", lesson: 26, sessionNo: 1 }],
    ["Lớp n5 - bai 3, buoi 2", { level: "N5", lesson: 3, sessionNo: 2 }],
    ["N4", { level: "N4", lesson: null, sessionNo: null }],
    ["Bài 30", { level: "N4", lesson: 30, sessionNo: null }],
    ["Dạy N5 online".normalize("NFD"), { level: "N5", lesson: null, sessionNo: null }],
    ["N4 Bài 26 Buổi 2".normalize("NFD"), { level: "N4", lesson: 26, sessionNo: 2 }],
  ])("reads %s", (title, expected) => expect(parseEventTitle(title)).toEqual(expected));

  it.each(["Khám răng", "N45 meeting", "Họp buổi 1"])("ignores %s", (title) =>
    expect(parseEventTitle(title)).toBeNull(),
  );
});

const short = (events: { title: string; day: string }[]) =>
  numberSessions(events).sessions.map((s) => `${s.day.slice(8)} ${s.level} ${s.lesson}.${s.sessionNo}`);

describe("numberSessions", () => {
  it("continues the lessons of each level on its own", () => {
    expect(
      short([
        { title: "N4", day: "2026-12-24" },
        { title: "N4 Bài 26 Buổi 1", day: "2026-12-22" },
        { title: "N5 Bài 2", day: "2026-12-23" },
        { title: "N5", day: "2026-12-26" },
        { title: "N4", day: "2026-12-29" },
      ]),
    ).toEqual(["22 N4 26.1", "23 N5 2.1", "24 N4 26.2", "26 N5 2.2", "29 N4 27.1"]);
  });

  it("reads the same lesson written twice as session 1 then 2", () => {
    expect(
      short([
        { title: "N4 Bài 26", day: "2026-12-22" },
        { title: "N4 Bài 26", day: "2026-12-24" },
      ]),
    ).toEqual(["22 N4 26.1", "24 N4 26.2"]);
  });

  it("reports what it cannot place, once per title", () => {
    const { sessions, skipped } = numberSessions([
      { title: "N4", day: "2026-12-01" },
      { title: "N4", day: "2026-12-03" },
      { title: "N5 Bài 26 Buổi 1", day: "2026-12-04" },
      { title: "Khám răng", day: "2026-12-05" },
      { title: "N5 Bài 25 Buổi 2", day: "2026-12-06" },
      { title: "N5 hết", day: "2026-12-08" },
    ]);
    expect(sessions).toHaveLength(1);
    expect(skipped).toEqual(["N4", "N5 Bài 26 Buổi 1", "Khám răng", "N5 hết"]);
  });
});

describe("planSync", () => {
  const classes: SyncClass[] = [
    { id: "a", name: "N4", level: "N4" },
    { id: "b", name: "Thứ 7", level: "N5" },
    { id: "c", name: "Online", level: "N5" },
  ];
  const stored = (over: Partial<StoredSession>): StoredSession => ({
    id: "s1",
    class_id: "a",
    lesson: 26,
    session_no: 1,
    teach_date: "2026-12-22",
    status: "planned",
    ...over,
  });
  const google = numberSessions([{ title: "N4 Bài 26 Buổi 1", day: "2026-12-23" }]);

  it("adds missing sessions to the class named in the title, else the oldest", () => {
    const plan = planSync(
      numberSessions([
        { title: "N5 Bài 2", day: "2026-12-23" },
        { title: "N5 Online", day: "2026-12-24" },
      ]),
      classes,
      [],
    );
    expect(plan.add.map((s) => s.classId)).toEqual(["b", "c"]);
  });

  it("moves a planned session whose day changed, and leaves equal ones alone", () => {
    expect(planSync(google, classes, [stored({})])).toEqual({
      add: [],
      move: [{ id: "s1", day: "2026-12-23" }],
      skipped: [],
    });
    expect(planSync(google, classes, [stored({ teach_date: "2026-12-23" })]).move).toEqual([]);
  });

  it("never touches a session that was taught or cancelled, or that Google does not have", () => {
    const other = stored({ id: "s2", lesson: 30 });
    expect(planSync(google, classes, [stored({ status: "taught" }), other])).toEqual({ add: [], move: [], skipped: [] });
  });

  it("reports events of a level without a class", () => {
    expect(planSync(google, [], []).skipped).toEqual(["N4 Bài 26 Buổi 1"]);
  });
});
