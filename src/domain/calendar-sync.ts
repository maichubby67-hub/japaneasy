// Turns Google Calendar events into teaching sessions.
//
// An event names its class level ("N4 Bài 26 Buổi 1"). Lesson and session may be
// left out: the event then continues from the one before it, two sessions a
// lesson, so a repeating "N4" event needs the lesson written only once.
import { N4_FIRST_LESSON, N4_LAST_LESSON, N5_LESSON_COUNT, SESSIONS_PER_LESSON } from "@/constants/app";
import type { IsoDate } from "./types";

export type ClassLevel = "N5" | "N4";

export interface CalendarEvent {
  title: string;
  day: IsoDate;
}

interface ParsedTitle {
  level: ClassLevel;
  lesson: number | null;
  sessionNo: number | null;
}

const LAST_LESSON: Record<ClassLevel, number> = { N5: N5_LESSON_COUNT, N4: N4_LAST_LESSON };

const levelOfLesson = (lesson: number): ClassLevel => (lesson >= N4_FIRST_LESSON ? "N4" : "N5");

function numberAfter(word: RegExp, title: string): number | null {
  const match = word.exec(title);
  return match ? Number(match[1]) : null;
}

/** Null when the event does not say which class it is for. */
export function parseEventTitle(raw: string): ParsedTitle | null {
  // Vietnamese typed on a phone may arrive with combining accents.
  const title = raw.normalize("NFC").toLowerCase();
  const lesson = numberAfter(/(?:bài|bai|第)\s*(\d{1,2})(?!\d)/u, title);
  const named = /(?<![\p{L}\d])n([45])(?!\d)/u.exec(title);
  const level = named ? (`N${named[1]}` as ClassLevel) : lesson ? levelOfLesson(lesson) : null;
  if (!level) return null;
  return { level, lesson, sessionNo: numberAfter(/(?:buổi|buoi)\s*([12])(?!\d)/u, title) };
}

export interface NumberedSession {
  level: ClassLevel;
  lesson: number;
  sessionNo: number;
  day: IsoDate;
  title: string;
}

export interface NumberedCalendar {
  sessions: NumberedSession[];
  /** Titles that could not be placed: no class, no lesson yet, or a repeated session. */
  skipped: string[];
}

/** Give every event a lesson and session number, in date order per level. */
export function numberSessions(events: readonly CalendarEvent[]): NumberedCalendar {
  const sessions: NumberedSession[] = [];
  const skipped = new Set<string>();
  const previous = new Map<ClassLevel, { lesson: number; sessionNo: number }>();
  const used = new Set<string>();

  for (const { title, day } of [...events].sort((a, b) => a.day.localeCompare(b.day))) {
    const parsed = parseEventTitle(title);
    const last = parsed ? previous.get(parsed.level) : undefined;
    const next = parsed && place(parsed, last);
    if (!parsed || !next || levelOfLesson(next.lesson) !== parsed.level || next.lesson > LAST_LESSON[parsed.level]) {
      skipped.add(title);
      continue;
    }
    const key = sessionKey(parsed.level, next.lesson, next.sessionNo);
    if (used.has(key)) {
      skipped.add(title);
      continue;
    }
    used.add(key);
    previous.set(parsed.level, next);
    sessions.push({ level: parsed.level, ...next, day, title });
  }
  return { sessions, skipped: [...skipped] };
}

function place({ lesson, sessionNo }: ParsedTitle, last: { lesson: number; sessionNo: number } | undefined) {
  if (lesson !== null) {
    // "Bài 26" twice in a row means its first and then its second session.
    const following = last?.lesson === lesson && last.sessionNo < SESSIONS_PER_LESSON ? last.sessionNo + 1 : 1;
    return { lesson, sessionNo: sessionNo ?? following };
  }
  if (!last) return null;
  return last.sessionNo < SESSIONS_PER_LESSON
    ? { lesson: last.lesson, sessionNo: last.sessionNo + 1 }
    : { lesson: last.lesson + 1, sessionNo: 1 };
}

const sessionKey = (owner: string, lesson: number, sessionNo: number) => `${owner}/${lesson}/${sessionNo}`;

export interface SyncClass {
  id: string;
  name: string;
  level: ClassLevel;
}

export interface StoredSession {
  id: string;
  class_id: string;
  lesson: number;
  session_no: number;
  teach_date: IsoDate;
  status: string;
}

export interface SyncPlan {
  add: { classId: string; lesson: number; sessionNo: number; day: IsoDate }[];
  move: { id: string; day: IsoDate }[];
  skipped: string[];
}

/**
 * What to change so the web calendar matches Google. Sessions are only added or
 * moved, never deleted, and one already taught or cancelled keeps its date.
 * `classes` are in creation order: with several of one level, an event goes to
 * the class it names, otherwise to the oldest.
 */
export function planSync(
  { sessions, skipped }: NumberedCalendar,
  classes: readonly SyncClass[],
  stored: readonly StoredSession[],
): SyncPlan {
  const storedByKey = new Map(stored.map((s) => [sessionKey(s.class_id, s.lesson, s.session_no), s]));
  const plan: SyncPlan = { add: [], move: [], skipped: [...skipped] };
  for (const { level, lesson, sessionNo, day, title } of sessions) {
    const ofLevel = classes.filter((c) => c.level === level);
    const target = ofLevel.find((c) => c.name !== level && title.includes(c.name)) ?? ofLevel[0];
    if (!target) {
      plan.skipped.push(title);
      continue;
    }
    const current = storedByKey.get(sessionKey(target.id, lesson, sessionNo));
    if (!current) plan.add.push({ classId: target.id, lesson, sessionNo, day });
    else if (current.status === "planned" && current.teach_date !== day) plan.move.push({ id: current.id, day });
  }
  return plan;
}

/** Answer of the `calendar-sync` Edge Function. */
export type CalendarSyncResponse =
  | { status: "not_connected" }
  | { status: "synced"; changed: number; skipped: string[] };
