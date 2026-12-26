// Student streak: records the visit, uses restreaks and pays milestones.
// Deployed code is the bundle made by `npm run build:functions`.
import { withSupabase } from "@supabase/server";
import { dayOf } from "@/domain/calendar";
import type { FunctionErrorResponse } from "@/domain/homework-api";
import { RewardsRequestSchema, type RewardsSummary } from "@/domain/rewards-api";
import { openApp, restreak } from "@/lib/rewards";
import { supabaseRewardStore } from "@/lib/rewards-store";
import type { Database } from "@/lib/supabase/database.types";

const STATUS = { badRequest: 400, forbidden: 403, serverError: 500 } as const;

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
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

    const store = supabaseRewardStore(supabaseAdmin, studentId);
    const today = dayOf(new Date());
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
