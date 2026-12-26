// Live classroom: grades one answer and hands it to the database, which decides
// whether the question is still open. The score is never sent back: students see
// it once the teacher reveals the answer.
// Deployed code is the bundle made by `npm run build:functions`.
import type { SupabaseClient } from "@supabase/supabase-js";
import { withSupabase } from "@supabase/server";
import type { FunctionErrorResponse } from "@/domain/homework-api";
import { LiveAnswerRequestSchema, type LiveAnswerResponse } from "@/domain/live-class";
import { isItemAnswered, itemPoints, itemScore, WorkbookGroupSchema, type WorkbookItem } from "@/domain/workbook";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
const STATUS = { badRequest: 400, forbidden: 403, serverError: 500 } as const;

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
}

/** The class answers one question at the same moment and its snapshot never changes, so it is read once. */
let latest: { id: string; item: WorkbookItem } | null = null;

async function loadItem(admin: Client, id: string): Promise<WorkbookItem | null> {
  if (latest?.id === id) return latest.item;
  const { data } = await admin.from("live_questions").select("snapshot").eq("id", id).maybeSingle().throwOnError();
  if (!data) return null;
  const [item] = WorkbookGroupSchema.parse(data.snapshot).items;
  latest = { id, item };
  return item;
}

const handler = {
  fetch: withSupabase<Database>({ auth: "user" }, async (request, { supabaseAdmin: admin, userClaims, jwtClaims }) => {
    const parsed = LiveAnswerRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(STATUS.badRequest, "invalid request");
    if (!userClaims?.id) return fail(STATUS.forbidden, "not signed in");
    const { id, liveQuestionId, answer } = parsed.data;
    try {
      const item = await loadItem(admin, liveQuestionId);
      if (!item) return fail(STATUS.forbidden, "not allowed");
      if (!isItemAnswered(item, answer)) return fail(STATUS.badRequest, "not every box is answered");
      const { data: status } = await admin
        .rpc("live_record_answer", {
          p_id: id,
          p_live_question: liveQuestionId,
          p_student: userClaims.id,
          p_auth_session: typeof jwtClaims?.session_id === "string" ? jwtClaims.session_id : null,
          p_answer: answer,
          p_score: itemScore(item, answer),
          p_max_score: itemPoints(item),
        })
        .throwOnError();
      if (status === "not_allowed") return fail(STATUS.forbidden, "not allowed");
      return Response.json({ status } satisfies LiveAnswerResponse);
    } catch (error) {
      console.error("live answer failed", { liveQuestionId, error });
      return fail(STATUS.serverError, "live class unavailable");
    }
  }),
};

export default handler;
