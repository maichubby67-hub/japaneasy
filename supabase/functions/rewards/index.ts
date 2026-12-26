// Student streak: records the visit, uses restreaks and pays milestones.
// Deployed code is the bundle made by `npm run build:functions`.
import type { SupabaseClient } from "@supabase/supabase-js";
import { withSupabase } from "@supabase/server";
import { APP_TIME_ZONE } from "@/constants/app";
import type { FunctionErrorResponse } from "@/domain/homework-api";
import { isoDateIn } from "@/domain/rewards";
import { RewardsRequestSchema, type RewardsSummary } from "@/domain/rewards-api";
import { openApp, restreak, type RewardStore } from "@/lib/rewards";
import type { Database } from "@/lib/supabase/database.types";

const STATUS = { badRequest: 400, forbidden: 403, serverError: 500 } as const;

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
}

/** Writes with the admin client: students have no write access to these tables. */
function supabaseStore(admin: SupabaseClient<Database>, studentId: string): RewardStore {
  return {
    async loadDays() {
      const { data, error } = await admin
        .from("study_days")
        .select("day, restored_on")
        .eq("student_id", studentId)
        .order("day", { ascending: false });
      if (error) throw error;
      return data.map((d) => ({ day: d.day, restoredOn: d.restored_on }));
    },
    async addDays(days) {
      const { error } = await admin.from("study_days").upsert(
        days.map((d) => ({ student_id: studentId, day: d.day, restored_on: d.restoredOn })),
        { onConflict: "student_id,day", ignoreDuplicates: true },
      );
      if (error) throw error;
    },
    async saveStreak(streak) {
      const { error } = await admin.from("student_streaks").upsert({
        student_id: studentId,
        days: streak.days,
        started_on: streak.startedOn,
        last_day: streak.lastDay,
      });
      if (error) throw error;
    },
    async payMilestone({ sourceKey, bonus, earnedOn }) {
      const { data, error } = await admin
        .from("coin_entries")
        .upsert(
          { student_id: studentId, reason: "milestone", source_key: sourceKey, base_amount: 0, bonus, earned_on: earnedOn },
          { onConflict: "student_id,source_key", ignoreDuplicates: true },
        )
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },
    async balance() {
      const { data, error } = await admin.rpc("coin_balance", { p_student: studentId });
      if (error) throw error;
      return data;
    },
  };
}

const handler = {
  fetch: withSupabase<Database>({ auth: "user" }, async (request, { supabase, supabaseAdmin, userClaims }) => {
    const parsed = RewardsRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(STATUS.badRequest, "invalid request");
    const studentId = userClaims?.id;
    if (!studentId) return fail(STATUS.forbidden, "not signed in");

    // Read as the caller: RLS hides the profile from a device the teacher removed.
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", studentId).maybeSingle();
    if (profile?.role !== "student") return fail(STATUS.forbidden, "students only");

    const store = supabaseStore(supabaseAdmin, studentId);
    const today = isoDateIn(APP_TIME_ZONE, new Date());
    try {
      const summary = await (parsed.data.action === "open" ? openApp(store, today) : restreak(store, today));
      return Response.json(summary satisfies RewardsSummary);
    } catch (error) {
      console.error("rewards failed", { action: parsed.data.action, error });
      return fail(STATUS.serverError, "rewards unavailable");
    }
  }),
};

export default handler;
