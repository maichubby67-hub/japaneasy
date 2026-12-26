import { z } from "zod";
import { DB_PAGE_ROWS, SESSIONS_PER_PAGE } from "@/constants/app";
import { WorkbookQuestionSchema } from "@/domain/homework-exercises";
import { AnswersSchema, SnapshotQuestionSchema } from "@/domain/schemas";
import {
  answerTexts,
  boxResults,
  buildHomeworkReport,
  canFreeze,
  isEnrolledAt,
  questionLabel,
  sessionCutoff,
  SessionReportSchema,
  splitStored,
  studentWorks,
  type AssignedQuestion,
  type HomeworkReport,
  type ReportAnswer,
  type StudentSessionWork,
} from "@/domain/session-report";
import type { IsoDate } from "@/domain/types";
import { mainClasses, type JlptLevel } from "@/domain/workbook";
import { getSupabase } from "@/lib/supabase/client";

export interface SessionStudent extends StudentSessionWork {
  /** Finished everything, but some of it after its deadline. */
  late: boolean;
}

export interface SessionProgress {
  id: string;
  level: string;
  lesson: number;
  sessionNo: number;
  teachDate: IsoDate;
  content: string;
  homework: HomeworkReport[];
  /** The last deadline has passed: the numbers no longer change. */
  isFinal: boolean;
  students: SessionStudent[];
}

const AssignedQuestionSchema = z.union([WorkbookQuestionSchema, SnapshotQuestionSchema]);
/** Results of homework submitted before single answers had a table of their own. */
const OldResultsSchema = z.array(z.object({ id: z.string(), correct: z.boolean() })).catch([]);

/** Every row of a query, page by page. The query needs a fixed order. */
async function allRows<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data } = await page(rows.length, rows.length + DB_PAGE_ROWS - 1);
    rows.push(...data);
    if (data.length < DB_PAGE_ROWS) return rows;
  }
}

interface Assignment {
  id: string;
  title: string;
  dueAt: string;
  cutoff: number;
}

/** Count homework from the stored answers. */
async function buildReports(assignments: Assignment[], now: number): Promise<Map<string, HomeworkReport>> {
  if (assignments.length === 0) return new Map();
  const supabase = getSupabase();
  const ids = assignments.map((a) => a.id);
  const [questions, answers, { data: attempts }, { data: targets }, { data: enrollments }, { data: profiles }] =
    await Promise.all([
      allRows((from, to) =>
        supabase
          .from("assignment_questions")
          .select("assignment_id, snapshot")
          .in("assignment_id", ids)
          .order("assignment_id")
          .order("position")
          .range(from, to)
          .throwOnError(),
      ),
      allRows((from, to) =>
        supabase
          .from("student_answers")
          .select("assignment_id, student_id, question_id, score, max_score, submitted_at")
          .in("assignment_id", ids)
          .order("id")
          .range(from, to)
          .throwOnError(),
      ),
      supabase
        .from("attempts")
        .select("assignment_id, student_id, results, submitted_at")
        .in("assignment_id", ids)
        .throwOnError(),
      supabase
        .from("assignment_targets")
        .select("assignment_id, class_id, student_id")
        .in("assignment_id", ids)
        .throwOnError(),
      supabase.from("class_enrollments").select("class_id, student_id, joined_at, left_at").throwOnError(),
      supabase.from("profiles").select("id, full_name, email").eq("role", "student").order("full_name").throwOnError(),
    ]);

  const exerciseIdOf = (q: AssignedQuestion) => (q.kind === "workbook" ? q.exerciseId : null);
  const parsed = questions.map((q) => ({
    assignmentId: q.assignment_id,
    question: AssignedQuestionSchema.parse(q.snapshot),
  }));
  const { data: exercises } = await supabase
    .from("exercises")
    .select("id, title, grammar_point")
    .in("id", [...new Set(parsed.flatMap((p) => exerciseIdOf(p.question) ?? []))])
    .throwOnError();
  const topics = new Map(exercises.map((e) => [e.id, e.grammar_point ?? e.title]));

  return new Map(
    assignments.map(({ id, title, dueAt, cutoff }) => {
      const stored = answers
        .filter((a) => a.assignment_id === id)
        .map((a): ReportAnswer => ({
          studentId: a.student_id,
          questionId: a.question_id,
          score: a.score,
          maxScore: a.max_score,
          submittedAt: a.submitted_at,
        }));
      const known = new Set(stored.map((a) => `${a.studentId} ${a.questionId}`));
      const old = attempts
        .filter((a) => a.assignment_id === id)
        .flatMap((a) =>
          OldResultsSchema.parse(a.results).map((r): ReportAnswer => ({
            studentId: a.student_id,
            questionId: r.id,
            score: r.correct ? 1 : 0,
            maxScore: 1,
            submittedAt: a.submitted_at,
          })),
        )
        .filter((a) => !known.has(`${a.studentId} ${a.questionId}`));
      const own = [...stored, ...old];

      const moment = Math.min(cutoff, now);
      const given = targets.filter((t) => t.assignment_id === id);
      const recipients = new Set([
        ...given.flatMap((t) => t.student_id ?? []),
        ...enrollments
          .filter((e) => given.some((t) => t.class_id === e.class_id) && isEnrolledAt(e, moment))
          .map((e) => e.student_id),
        ...own.map((a) => a.studentId),
      ]);
      const report = buildHomeworkReport({
        id,
        title,
        dueAt,
        cutoff,
        questions: parsed.filter((p) => p.assignmentId === id).map((p) => p.question),
        topicOf: (q) => topics.get(exerciseIdOf(q) ?? "") ?? null,
        students: profiles.filter((p) => recipients.has(p.id)).map((p) => ({ id: p.id, name: p.full_name || p.email })),
        answers: own,
      });
      return [id, report];
    }),
  );
}

export interface SessionPage {
  sessions: SessionProgress[];
  hasMore: boolean;
}

/**
 * Taught sessions, newest first, with the results of their homework. Results
 * past their last deadline are also stored once in session_reports, which
 * nobody can edit, and read from there afterwards.
 */
export async function loadSessionProgress(
  level: JlptLevel["level"] | null,
  today: IsoDate,
  pages: number,
): Promise<SessionPage> {
  const supabase = getSupabase();
  const now = Date.now();
  const limit = pages * SESSIONS_PER_PAGE;
  const { data: allClasses } = await supabase.from("classes").select("id, level").order("created_at").throwOnError();
  const classes = mainClasses(allClasses).filter((c) => level === null || c.level === level);
  const levelOf = new Map(classes.map((c) => [c.id, c.level]));
  const { data: found } = await supabase
    .from("class_sessions")
    .select("id, class_id, lesson, session_no, teach_date, content")
    .in("class_id", [...levelOf.keys()])
    .lte("teach_date", today)
    .neq("status", "cancelled")
    .order("teach_date", { ascending: false })
    .order("created_at", { ascending: false })
    // One more than shown tells whether older sessions exist.
    .limit(limit + 1)
    .throwOnError();
  const sessions = found.slice(0, limit);
  const sessionIds = sessions.map((s) => s.id);
  const [{ data: assignments }, { data: reports }] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, due_at, class_session_id")
      .in("class_session_id", sessionIds)
      .order("due_at")
      .throwOnError(),
    supabase.from("session_reports").select("class_session_id, results").in("class_session_id", sessionIds).throwOnError(),
  ]);

  const storedOf = new Map(
    reports.map((r) => [r.class_session_id, SessionReportSchema.safeParse(r.results).data?.homework ?? []]),
  );
  const planned = sessions.map((session) => {
    const own = assignments
      .filter((a) => a.class_session_id === session.id)
      .map((a) => ({ id: a.id, title: a.title, dueAt: a.due_at }));
    const cutoff = sessionCutoff(own);
    return { session, own, cutoff, ...splitStored(own, storedOf.get(session.id) ?? []) };
  });
  const [built, { data: attempts }] = await Promise.all([
    buildReports(
      planned.flatMap(({ toCount, cutoff }) => toCount.map((a) => ({ ...a, cutoff: cutoff ?? now }))),
      now,
    ),
    supabase
      .from("attempts")
      .select("assignment_id, student_id, override_score, completed_at")
      .in("assignment_id", assignments.map((a) => a.id))
      .throwOnError(),
  ]);

  const toStore = planned.filter((p) => !storedOf.has(p.session.id) && canFreeze(p.cutoff, now));
  if (toStore.length > 0) {
    const { error } = await supabase.from("session_reports").upsert(
      toStore.map((p) => ({
        class_session_id: p.session.id,
        results: { homework: p.toCount.flatMap((a) => built.get(a.id) ?? []) },
      })),
      { onConflict: "class_session_id", ignoreDuplicates: true },
    );
    // Not lost: the same numbers are counted again on the next visit.
    if (error) console.error("session report not stored", error.code, error.message);
  }

  const attemptOf = new Map(attempts.map((a) => [`${a.assignment_id} ${a.student_id}`, a]));
  return {
    hasMore: found.length > limit,
    sessions: planned.map(({ session, own, cutoff, kept, toCount }) => {
      const homework = [...kept, ...toCount.flatMap((a) => built.get(a.id) ?? [])];
      const isLate = (studentId: string) => {
        const given = own.filter((a) => homework.some((h) => h.id === a.id && h.students.some((s) => s.id === studentId)));
        const finished = given.map((a) => ({
          dueAt: a.dueAt,
          completedAt: attemptOf.get(`${a.id} ${studentId}`)?.completed_at,
        }));
        return (
          finished.every((f) => f.completedAt) &&
          finished.some((f) => new Date(f.completedAt ?? f.dueAt) > new Date(f.dueAt))
        );
      };
      return {
        id: session.id,
        level: levelOf.get(session.class_id) ?? "",
        lesson: session.lesson,
        sessionNo: session.session_no,
        teachDate: session.teach_date,
        content: session.content,
        homework,
        isFinal: homework.length > 0 && (cutoff === null || cutoff < now),
        students: studentWorks(
          homework,
          (homeworkId, studentId) => attemptOf.get(`${homeworkId} ${studentId}`)?.override_score ?? null,
        ).map((s) => ({ ...s, late: isLate(s.id) })),
      };
    }),
  };
}

export interface AnswerRow {
  id: string;
  label: string;
  given: string[];
  key: string[];
  isRight: boolean;
  submittedAt: string;
}

/** Everything one student submitted for these homeworks, in the order it was assigned. */
export async function loadStudentAnswers(studentId: string, homeworkIds: string[]): Promise<AnswerRow[]> {
  const supabase = getSupabase();
  const [questions, answers, { data: attempts }] = await Promise.all([
    allRows((from, to) =>
      supabase
        .from("assignment_questions")
        .select("assignment_id, snapshot")
        .in("assignment_id", homeworkIds)
        .order("assignment_id")
        .order("position")
        .range(from, to)
        .throwOnError(),
    ),
    allRows((from, to) =>
      supabase
        .from("student_answers")
        .select("assignment_id, question_id, answer, score, max_score, submitted_at")
        .in("assignment_id", homeworkIds)
        .eq("student_id", studentId)
        .order("id")
        .range(from, to)
        .throwOnError(),
    ),
    supabase
      .from("attempts")
      .select("assignment_id, answers, results, submitted_at")
      .in("assignment_id", homeworkIds)
      .eq("student_id", studentId)
      .throwOnError(),
  ]);
  return questions.flatMap(({ assignment_id: homeworkId, snapshot }) => {
    const question = AssignedQuestionSchema.parse(snapshot);
    const row = (answer: unknown, isRight: boolean, submittedAt: string): AnswerRow[] => {
      const parsed = AnswersSchema.safeParse({ [question.id]: answer });
      return [
        {
          id: `${homeworkId} ${question.id}`,
          label: questionLabel(question),
          ...answerTexts(question, parsed.data?.[question.id] ?? null),
          isRight,
          submittedAt,
        },
      ];
    };
    const stored = answers.find((a) => a.assignment_id === homeworkId && a.question_id === question.id);
    if (stored) return row(stored.answer, stored.score === stored.max_score, stored.submitted_at);
    const attempt = attempts.find((a) => a.assignment_id === homeworkId);
    const old = OldResultsSchema.parse(attempt?.results).find((r) => r.id === question.id);
    if (!attempt || !old) return [];
    return row(AnswersSchema.safeParse(attempt.answers).data?.[question.id], old.correct, attempt.submitted_at);
  });
}

export interface WrongAnswer {
  studentId: string;
  /** One entry per answer box. */
  boxes: { text: string; isRight: boolean }[];
}

/** Everyone who got one question wrong up to the cutoff, with what they wrote. */
export async function loadWrongAnswers(
  homeworkId: string,
  questionId: string,
  cutoff: number,
): Promise<{ key: string[]; wrong: WrongAnswer[] }> {
  const supabase = getSupabase();
  const [{ data: assigned }, { data: answers }, { data: attempts }] = await Promise.all([
    supabase
      .from("assignment_questions")
      .select("snapshot")
      .eq("assignment_id", homeworkId)
      .eq("snapshot->>id", questionId)
      .single()
      .throwOnError(),
    supabase
      .from("student_answers")
      .select("student_id, answer, score, max_score, submitted_at")
      .match({ assignment_id: homeworkId, question_id: questionId })
      .throwOnError(),
    supabase
      .from("attempts")
      .select("student_id, answers, results, submitted_at")
      .eq("assignment_id", homeworkId)
      .throwOnError(),
  ]);
  const question = AssignedQuestionSchema.parse(assigned.snapshot);
  const stored = answers.map((a) => ({
    studentId: a.student_id,
    answer: a.answer as unknown,
    isRight: a.score === a.max_score,
    submittedAt: a.submitted_at,
  }));
  const old = attempts.flatMap((a) => {
    const result = OldResultsSchema.parse(a.results).find((r) => r.id === questionId);
    if (!result || stored.some((s) => s.studentId === a.student_id)) return [];
    const answer: unknown = AnswersSchema.safeParse(a.answers).data?.[questionId];
    return [{ studentId: a.student_id, answer, isRight: result.correct, submittedAt: a.submitted_at }];
  });
  const wrong = [...stored, ...old]
    .filter((a) => !a.isRight && new Date(a.submittedAt).getTime() <= cutoff)
    .map(({ studentId, answer }) => {
      const parsed = AnswersSchema.safeParse({ [questionId]: answer }).data?.[questionId] ?? null;
      const results = boxResults(question, parsed);
      const { given } = answerTexts(question, parsed);
      return { studentId, boxes: given.map((text, i) => ({ text, isRight: results?.[i] ?? false })) };
    });
  return { key: answerTexts(question, null).key, wrong };
}
