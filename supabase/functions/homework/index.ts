// Student homework: serves questions without answers, and grades submissions.
// Deployed code is the bundle made by `npm run build:functions`.
import { withSupabase } from "@supabase/server";
import { gradeSubmission } from "@/domain/grading";
import {
  HomeworkRequestSchema,
  type FunctionErrorResponse,
  type LoadHomeworkResponse,
  type SubmitHomeworkResponse,
} from "@/domain/homework-api";
import { toPublicQuestion } from "@/domain/questions";
import { loadSnapshotQuestions } from "@/lib/homework";
import type { Database } from "@/lib/supabase/database.types";

const STATUS = { badRequest: 400, forbidden: 403, conflict: 409, serverError: 500 } as const;

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
}

const handler = {
  fetch: withSupabase<Database>({ auth: "user" }, async (request, { supabase, supabaseAdmin, userClaims }) => {
    const parsed = HomeworkRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(STATUS.badRequest, "invalid request");
    const studentId = userClaims?.id;
    if (!studentId) return fail(STATUS.forbidden, "not signed in");
    const { assignmentId } = parsed.data;

    // Both reads run as the caller. RLS returns the assignment to a student only
    // if it is published and assigned to them; the teacher uses the preview.
    const [{ data: profile }, { data: assignment }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", studentId).maybeSingle(),
      supabase.from("assignments").select("id").eq("id", assignmentId).maybeSingle(),
    ]);
    if (profile?.role !== "student" || !assignment) return fail(STATUS.forbidden, "not assigned");

    const loaded = await loadSnapshotQuestions(supabaseAdmin, assignmentId);
    if (!loaded.ok) return fail(STATUS.serverError, loaded.reason);

    if (parsed.data.action === "load") {
      return Response.json({ questions: loaded.questions.map(toPublicQuestion) } satisfies LoadHomeworkResponse);
    }

    const { answers } = parsed.data;
    const result = gradeSubmission(loaded.questions, answers);
    const { error } = await supabaseAdmin.from("attempts").insert({
      assignment_id: assignmentId,
      student_id: studentId,
      answers,
      results: result.perQuestion,
      score: result.score,
      max_score: result.maxScore,
    });
    // Unique (assignment_id, student_id): a second submission is rejected here.
    if (error) return fail(STATUS.conflict, error.message);

    // The draft is no longer needed once the attempt is stored.
    const { error: draftError } = await supabase
      .from("attempt_drafts")
      .delete()
      .eq("assignment_id", assignmentId)
      .eq("student_id", studentId);
    if (draftError) console.error("draft cleanup failed", { code: draftError.code, message: draftError.message });
    return Response.json({ result } satisfies SubmitHomeworkResponse);
  }),
};

export default handler;
