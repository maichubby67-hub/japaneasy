// Student homework: serves questions without answers, and grades submissions.
// Deployed code is the bundle made by `npm run build:functions`.
import type { SupabaseClient } from "@supabase/supabase-js";
import { withSupabase } from "@supabase/server";
import { gradeSubmission, type GradeResult } from "@/domain/grading";
import {
  HomeworkRequestSchema,
  type FunctionErrorResponse,
  type LoadHomeworkResponse,
  type SubmitExerciseResponse,
  type SubmitHomeworkResponse,
} from "@/domain/homework-api";
import { gradeExercise, sumScores, type GradedAnswer, type WorkbookAnswers } from "@/domain/homework-exercises";
import { toPublicQuestion } from "@/domain/questions";
import type { Answer, Question } from "@/domain/types";
import { loadExercises, loadSnapshot, type Snapshot } from "@/lib/homework";
import type { Database, Json } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
const STATUS = { badRequest: 400, forbidden: 403, conflict: 409, serverError: 500 } as const;
const UNIQUE_VIOLATION = "23505";

interface Work {
  assignmentId: string;
  studentId: string;
}

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
}

/** Everything the student has submitted for this homework so far. */
async function loadSubmitted(admin: Client, { assignmentId, studentId }: Work) {
  const { data } = await admin
    .from("student_answers")
    .select("question_id, answer, score, max_score")
    .eq("assignment_id", assignmentId)
    .eq("student_id", studentId)
    .throwOnError();
  return { rows: data, answers: Object.fromEntries(data.map((r) => [r.question_id, r.answer])) as WorkbookAnswers };
}

/** Single questions as graded answers; null when one is still open. */
function gradeSingles(questions: Question[], answers: WorkbookAnswers): GradedAnswer[] | null {
  const correct = new Map(
    gradeSubmission(questions, answers as Record<string, Answer>).perQuestion.map((r) => [r.id, r.correct]),
  );
  const graded = questions.flatMap((q) => {
    const answer = answers[q.id];
    if (typeof answer !== "number" && (typeof answer !== "string" || answer.trim() === "")) return [];
    return [{ questionId: q.id, answer, score: correct.get(q.id) ? 1 : 0, maxScore: 1 }];
  });
  return graded.length === questions.length ? graded : null;
}

/** Questions submitted before keep their first submission. */
async function storeAnswers(admin: Client, { assignmentId, studentId }: Work, graded: GradedAnswer[]) {
  const { error } = await admin.from("student_answers").insert(
    graded.map((g) => ({
      id: crypto.randomUUID(),
      assignment_id: assignmentId,
      student_id: studentId,
      question_id: g.questionId,
      answer: g.answer,
      score: g.score,
      max_score: g.maxScore,
    })),
  );
  if (error && error.code !== UNIQUE_VIOLATION) throw error;
}

/** The draft is no longer needed once everything is submitted. */
async function deleteDraft(admin: Client, { assignmentId, studentId }: Work) {
  const { error } = await admin
    .from("attempt_drafts")
    .delete()
    .match({ assignment_id: assignmentId, student_id: studentId });
  if (error) console.error("draft cleanup failed", { code: error.code, message: error.message });
}

/**
 * Bring the attempt (the homework's running total) up to date with the stored
 * answers. Two exercises may be submitted at the same moment from two devices,
 * so it repeats until no new answer appeared while it was writing.
 */
async function updateAttempt(admin: Client, work: Work, { singles, workbook }: Snapshot) {
  let submitted = await loadSubmitted(admin, work);
  for (;;) {
    const { rows, answers } = submitted;
    const singlesDone = singles.length > 0 && singles.every((q) => q.id in answers);
    const now = new Date().toISOString();
    await admin
      .from("attempts")
      .upsert(
        {
          assignment_id: work.assignmentId,
          student_id: work.studentId,
          answers: answers as Json,
          results: singlesDone ? gradeSubmission(singles, answers as Record<string, Answer>).perQuestion : [],
          ...sumScores(rows),
          submitted_at: now,
          completed_at: rows.length === singles.length + workbook.length ? now : null,
        },
        { onConflict: "assignment_id,student_id" },
      )
      .throwOnError();
    submitted = await loadSubmitted(admin, work);
    if (submitted.rows.length > rows.length) continue;
    if (rows.length === singles.length + workbook.length) await deleteDraft(admin, work);
    return answers;
  }
}

const handler = {
  fetch: withSupabase<Database>({ auth: "user" }, async (request, context) => {
    const { supabase, supabaseAdmin: admin, userClaims, jwtClaims } = context;
    const parsed = HomeworkRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(STATUS.badRequest, "invalid request");
    const studentId = userClaims?.id;
    if (!studentId) return fail(STATUS.forbidden, "not signed in");
    const { assignmentId } = parsed.data;
    const work: Work = { assignmentId, studentId };

    // Both reads run as the caller. RLS returns the assignment to a student only
    // if it is published and assigned to them; the teacher uses the preview.
    const [{ data: profile }, { data: assignment }] = await Promise.all([
      supabase.from("profiles").select("role").eq("id", studentId).maybeSingle(),
      supabase.from("assignments").select("id").eq("id", assignmentId).maybeSingle(),
    ]);
    if (profile?.role !== "student" || !assignment) return fail(STATUS.forbidden, "not assigned");

    try {
      const loaded = await loadSnapshot(admin, assignmentId);
      if (!loaded.ok) return fail(STATUS.serverError, loaded.reason);
      const { singles, workbook } = loaded.snapshot;

      if (parsed.data.action === "load") {
        const { answers } = await loadSubmitted(admin, work);
        const [exercises] = await Promise.all([
          loadExercises(admin, workbook, answers),
          // Tells the teacher when each device was last used.
          admin
            .from("student_devices")
            .update({ last_seen_at: new Date().toISOString() })
            .eq("auth_session_id", String(jwtClaims?.session_id)),
        ]);
        return Response.json({ questions: singles.map(toPublicQuestion), exercises } satisfies LoadHomeworkResponse);
      }

      const { exerciseId, answers } = parsed.data;
      const own = workbook.filter((q) => q.exerciseId === exerciseId);
      const graded = exerciseId ? gradeExercise(own, answers) : gradeSingles(singles, answers);
      if (!graded || graded.length === 0) return fail(STATUS.badRequest, "not every question is answered");

      const { data: attempt } = await admin
        .from("attempts")
        .select("completed_at")
        .match({ assignment_id: assignmentId, student_id: studentId })
        .maybeSingle()
        .throwOnError();
      let stored = (await loadSubmitted(admin, work)).answers;
      const isRepeat = graded.every((g) => g.questionId in stored);
      // Finished before answers were stored one by one: that result stays as it is.
      if (attempt?.completed_at && !isRepeat) return fail(STATUS.conflict, "already submitted");
      if (!attempt?.completed_at) {
        if (!isRepeat) await storeAnswers(admin, work, graded);
        stored = await updateAttempt(admin, work, loaded.snapshot);
      }

      // Graded from what is stored, so a repeated request shows the first submission.
      if (exerciseId) {
        const [exercise] = await loadExercises(admin, own, stored);
        return Response.json({ exercise } satisfies SubmitExerciseResponse);
      }
      const result: GradeResult = gradeSubmission(singles, stored as Record<string, Answer>);
      return Response.json({ result } satisfies SubmitHomeworkResponse);
    } catch (error) {
      console.error("homework failed", { action: parsed.data.action, assignmentId, error });
      return fail(STATUS.serverError, "homework unavailable");
    }
  }),
};

export default handler;
