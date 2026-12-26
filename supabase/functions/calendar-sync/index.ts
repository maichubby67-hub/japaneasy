// Copies teaching sessions from the teacher's Google Calendar into class_sessions.
// The calendar's private address stays in a Supabase secret; it is never logged
// or returned. Deployed code is the bundle made by `npm run build:functions`.
import { withSupabase } from "@supabase/server";
import {
  CALENDAR_DAYS_AHEAD,
  CALENDAR_FETCH_TIMEOUT_MS,
  CALENDAR_HOST,
  CALENDAR_SECRET_NAME,
} from "@/constants/app";
import { SESSION_TOPICS } from "@/constants/labels.vi";
import { addDays, dayOf } from "@/domain/calendar";
import { numberSessions, planSync, type CalendarSyncResponse } from "@/domain/calendar-sync";
import type { FunctionErrorResponse } from "@/domain/homework-api";
import { readIcsEvents } from "@/lib/ics";
import type { Database } from "@/lib/supabase/database.types";

declare const Deno: { env: { get(name: string): string | undefined } };

const STATUS = { forbidden: 403, serverError: 500, badGateway: 502 } as const;

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
}

/** Null when the address is not a Google Calendar feed or Google refuses it. */
async function fetchFeed(address: string): Promise<string | null> {
  const url = URL.canParse(address) ? new URL(address) : null;
  if (url?.protocol !== "https:" || url.hostname !== CALENDAR_HOST) return null;
  try {
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(CALENDAR_FETCH_TIMEOUT_MS),
    });
    return response.ok ? await response.text() : null;
  } catch {
    // The error text may contain the private address, so it is not logged.
    return null;
  }
}

const handler = {
  fetch: withSupabase<Database>({ auth: "user" }, async (_request, { supabase, userClaims }) => {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userClaims?.id ?? "")
      .maybeSingle();
    if (profile?.role !== "admin") return fail(STATUS.forbidden, "teacher only");

    const address = Deno.env.get(CALENDAR_SECRET_NAME)?.trim();
    if (!address) return Response.json({ status: "not_connected" } satisfies CalendarSyncResponse);
    const feed = await fetchFeed(address);
    if (feed === null) return fail(STATUS.badGateway, "calendar unreachable");

    // Everything below runs as the teacher, so RLS still applies.
    const [{ data: classes, error: classError }, { data: stored, error: sessionError }] = await Promise.all([
      supabase.from("classes").select("id, name, level").order("created_at"),
      supabase.from("class_sessions").select("id, class_id, lesson, session_no, teach_date, status"),
    ]);
    if (classError || sessionError) return fail(STATUS.serverError, "could not read the timetable");

    const lastDay = addDays(dayOf(new Date()), CALENDAR_DAYS_AHEAD);
    const plan = planSync(numberSessions(readIcsEvents(feed, lastDay)), classes, stored);
    const topics: Record<number, string> = SESSION_TOPICS;
    const results = await Promise.all([
      ...(plan.add.length > 0
        ? [
            supabase.from("class_sessions").upsert(
              plan.add.map((s) => ({
                class_id: s.classId,
                lesson: s.lesson,
                session_no: s.sessionNo,
                teach_date: s.day,
                content: topics[s.sessionNo] ?? "",
              })),
              // Two open tabs may sync at once: the second one changes nothing.
              { onConflict: "class_id,lesson,session_no", ignoreDuplicates: true },
            ),
          ]
        : []),
      ...plan.move.map((s) => supabase.from("class_sessions").update({ teach_date: s.day }).eq("id", s.id)),
    ]);
    const failed = results.find((r) => r.error)?.error;
    if (failed) {
      console.error("calendar sync write failed", { code: failed.code, message: failed.message });
      return fail(STATUS.serverError, "could not save the timetable");
    }
    return Response.json({
      status: "synced",
      changed: plan.add.length + plan.move.length,
      skipped: plan.skipped,
    } satisfies CalendarSyncResponse);
  }),
};

export default handler;
