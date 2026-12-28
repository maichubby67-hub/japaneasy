"use client";

import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DB_PAGE_ROWS,
  LIVE_FALLBACK_POLL_MS,
  LIVE_LOOKUP_MS,
  LIVE_PRESENT_WITHIN,
  LIVE_STUDENT_POLL_MS,
  LIVE_SUBMIT_RETRIES,
  LIVE_TEACHER_POLL_MS,
  SINGLE_QUESTION_SOURCES,
} from "@/constants/app";
import type { ExercisePart } from "@/components/portal/PartPicker";
import { BANK } from "@/constants/labels.vi";
import type { IsoDate } from "@/domain/types";
import {
  isEnded,
  mergeStudentState,
  mergeTeacherState,
  singleQuestionContent,
  toExercises,
  toPublicContent,
  toStudentExercises,
  withAnswer,
  withRoom,
  type LiveAnswerRequest,
  type LiveAnswerResponse,
  type LiveAnswerRow,
  type LiveContent,
  type LiveMode,
  type LiveRoom,
  type LiveStep,
  type LiveStudentState,
  type LiveTeacherState,
  type LiveWorkQuestion,
} from "@/domain/live-class";
import { groupResultId, mainClasses, WorkbookGroupSchema } from "@/domain/workbook";
import { freezeExercises, groupBank, workbookIdsOf } from "@/lib/exercise-bank";
import { rowToQuestion } from "@/lib/questions";
import type { Json } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/client";
import { callFunction } from "@/lib/supabase/functions";
import { loadWorkbookOutlines, loadWorkbooks } from "./workbooks";
import { useLiveChannel } from "./live-channel";

const OPEN_STATUSES = ["waiting", "active", "paused"] as const;
/** Marks the refs of single questions among the exercise refs picked for a class. */
const SINGLE_PREFIX = "question:";

// Opening a class ---------------------------------------------------------

export async function loadLiveSetup(today: IsoDate) {
  const supabase = getSupabase();
  const [outlines, { data: singles }, { data: allClasses }, { data: sessions }, { data: open }] =
    await Promise.all([
      loadWorkbookOutlines(),
      supabase
        .from("questions")
        .select("id, lesson, prompt")
        .in("source", SINGLE_QUESTION_SOURCES)
        .order("lesson")
        .order("created_at")
        .throwOnError(),
      supabase.from("classes").select("id, level").order("created_at").throwOnError(),
      supabase
        .from("class_sessions")
        .select("id, class_id, lesson, session_no")
        .eq("teach_date", today)
        .neq("status", "cancelled")
        .throwOnError(),
      supabase.from("live_sessions").select("id, class_id").in("status", OPEN_STATUSES).throwOnError(),
    ]);
  const singleParts: ExercisePart[] = [...Map.groupBy(singles, (q) => q.lesson)].map(([lesson, own]) => ({
    id: `singles-${lesson}`,
    lesson,
    title: BANK.singleQuestions,
    exercises: own.map((q) => ({ id: `${SINGLE_PREFIX}${q.id}`, title: q.prompt, questions: 1 })),
  }));
  const workbookParts = groupBank(outlines, []).flatMap(({ lesson, parts }): ExercisePart[] =>
    parts.map((p) => ({ ...p, lesson })),
  );
  return {
    parts: [...workbookParts, ...singleParts],
    classes: mainClasses(allClasses).map((c) => {
      const session = sessions.find((s) => s.class_id === c.id);
      return {
        id: c.id,
        level: c.level,
        today: session ? { id: session.id, lesson: session.lesson, sessionNo: session.session_no } : null,
        openId: open.find((s) => s.class_id === c.id)?.id ?? null,
      };
    }),
  };
}

async function loadContents(refs: readonly string[]): Promise<LiveContent[]> {
  const singleIds = refs.filter((r) => r.startsWith(SINGLE_PREFIX)).map((r) => r.slice(SINGLE_PREFIX.length));
  const exerciseRefs = refs.filter((r) => !r.startsWith(SINGLE_PREFIX));
  const workbooks = await loadWorkbooks(workbookIdsOf(exerciseRefs));
  const groups = workbooks.flatMap((w) =>
    w.parts.flatMap((p) => p.groups.filter((g) => refs.includes(groupResultId(w, p, g)))),
  );
  const questions = await freezeExercises(exerciseRefs);
  // Both lists are in textbook order, so the n-th exercise belongs to the n-th group.
  const exercises = [...Map.groupBy(questions, (q) => q.exerciseId).values()].flatMap((own, i) =>
    own.map((q): LiveContent => ({ ...groups[i], items: [{ ...q.item, id: q.id }] })),
  );
  if (singleIds.length === 0) return exercises;
  const { data: rows } = await getSupabase().from("questions").select("*").in("id", singleIds).throwOnError();
  const singles = singleIds.flatMap((id) => rows.filter((r) => r.id === id));
  return [...exercises, ...singles.map((r) => singleQuestionContent(rowToQuestion(r), BANK.lesson(r.lesson)))];
}

export async function createLiveSession(classId: string, classSessionId: string | null, refs: string[], mode: LiveMode) {
  const contents = await loadContents(refs);
  const { data } = await getSupabase()
    .rpc("live_create", {
      p_class: classId,
      p_class_session: classSessionId,
      p_questions: contents.map((c) => ({
        questionId: c.items[0].id,
        snapshot: c,
        publicSnapshot: toPublicContent(c),
      })) as unknown as Json,
      p_mode: mode,
    })
    .throwOnError();
  return data;
}

// Teacher -----------------------------------------------------------------

/** What does not change while the class runs: who is in it and what will be asked. */
async function loadLiveClass(sessionId: string) {
  const supabase = getSupabase();
  const [{ data: session }, { data: questions }] = await Promise.all([
    supabase.from("live_sessions").select("class_id, class_session_id").eq("id", sessionId).single().throwOnError(),
    supabase
      .from("live_questions")
      .select("id, snapshot")
      .eq("live_session_id", sessionId)
      .order("position")
      .limit(DB_PAGE_ROWS)
      .throwOnError(),
  ]);
  const [{ data: cls }, { data: enrolled }, { data: planned }] = await Promise.all([
    supabase.from("classes").select("level").eq("id", session.class_id).single().throwOnError(),
    supabase
      .from("class_enrollments")
      .select("student_id")
      .eq("class_id", session.class_id)
      .is("left_at", null)
      .throwOnError(),
    supabase
      .from("class_sessions")
      .select("lesson, session_no")
      .eq("id", session.class_session_id ?? session.class_id)
      .maybeSingle()
      .throwOnError(),
  ]);
  const { data: students } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", enrolled.map((e) => e.student_id))
    .order("full_name")
    .throwOnError();
  const contents = questions.map((q) => ({ id: q.id, content: WorkbookGroupSchema.parse(q.snapshot) }));
  return {
    level: cls.level,
    planned: planned && { lesson: planned.lesson, sessionNo: planned.session_no },
    students: students.map((s) => ({ id: s.id, name: s.full_name })),
    contents: new Map(contents.map((c) => [c.id, c.content])),
    exercises: toExercises(contents),
  };
}

export function useLiveClass(sessionId: string) {
  return useQuery({
    queryKey: ["live", "class", sessionId],
    queryFn: () => loadLiveClass(sessionId),
    staleTime: Infinity,
  });
}

async function fetchTeacherState(sessionId: string) {
  const { data } = await getSupabase()
    .rpc("live_teacher_state", { p_session: sessionId, p_present_within: LIVE_PRESENT_WITHIN })
    .throwOnError();
  return data as unknown as LiveTeacherState;
}

/** Live state of the control screen, plus the action that moves the class on. */
export function useTeacherLive(sessionId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["live", "teacher", sessionId];
  const known = () => queryClient.getQueryData<LiveTeacherState>(queryKey);
  const change = (update: (state: LiveTeacherState) => LiveTeacherState) =>
    queryClient.setQueryData<LiveTeacherState>(queryKey, (state) => state && update(state));
  const refresh = () => void queryClient.invalidateQueries({ queryKey });

  const listeningRoom = useLiveChannel(
    sessionId,
    "room",
    (m) => m.event === "state" && change((s) => withRoom(s, m.payload as LiveRoom)),
    refresh,
  );
  const listeningTeacher = useLiveChannel(
    sessionId,
    "teacher",
    (m) => (m.event === "answer" ? change((s) => withAnswer(s, m.payload as LiveAnswerRow)) : refresh()),
    refresh,
  );
  const isListening = listeningRoom && listeningTeacher;

  const state = useQuery({
    queryKey,
    queryFn: async () => {
      const incoming = await fetchTeacherState(sessionId);
      return mergeTeacherState(known(), incoming);
    },
    refetchInterval: ({ state: { data } }) =>
      data && isEnded(data.room) ? false : isListening ? LIVE_TEACHER_POLL_MS : LIVE_FALLBACK_POLL_MS,
    // The screen is projected while the teacher may be in another window.
    refetchIntervalInBackground: true,
  });

  const control = useMutation({
    mutationFn: async ({ action, questionId }: LiveStep | { action: "pause"; questionId?: undefined }) => {
      const { data } = await getSupabase()
        .rpc("live_control", { p_session: sessionId, p_action: action, p_question: questionId })
        .throwOnError();
      return data as unknown as LiveRoom;
    },
    // Every action states its target, so repeating one that already happened changes nothing.
    retry: LIVE_SUBMIT_RETRIES,
    onSuccess: (room) => {
      change((s) => withRoom(s, room));
      refresh();
    },
  });

  /** Self-paced class: shows the answers of these questions to every student. */
  const reveal = useMutation({
    mutationFn: async (questionIds: string[]) => {
      const { data } = await getSupabase()
        .rpc("live_reveal", { p_session: sessionId, p_questions: questionIds })
        .throwOnError();
      return data as unknown as LiveRoom;
    },
    retry: LIVE_SUBMIT_RETRIES,
    // The room alone does not say which questions were revealed: read them before the button is free again.
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
  return { state, control, reveal, isListening };
}

// Student -----------------------------------------------------------------

/** Whether a class of this student is running, for the way in from other pages. */
export const openLiveQuery = queryOptions({
  queryKey: ["live", "open"],
  queryFn: async () => {
    const { data } = await getSupabase()
      .from("live_sessions")
      .select("id")
      .in("status", OPEN_STATUSES)
      .limit(1)
      .throwOnError();
    return data.length > 0;
  },
  refetchInterval: LIVE_LOOKUP_MS,
});

async function sendAnswer(request: LiveAnswerRequest) {
  const result = await callFunction<LiveAnswerResponse>("live-answer", request);
  if (!result.ok) throw new Error(result.reason);
  return result.data;
}

const STUDENT_KEY = ["live", "student"];

/** The running class of the signed-in student; null while there is none. */
export function useStudentLive() {
  const queryClient = useQueryClient();
  const known = () => queryClient.getQueryData<LiveStudentState | null>(STUDENT_KEY);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: STUDENT_KEY });
  const sessionId = known()?.room.id;
  const isListening = useLiveChannel(
    sessionId,
    "room",
    (m) => {
      if (m.event !== "state") return;
      queryClient.setQueryData<LiveStudentState | null>(
        STUDENT_KEY,
        (state) => state && mergeStudentState(state, { room: m.payload as LiveRoom, mine: state.mine }),
      );
    },
    refresh,
  );
  const state = useQuery({
    queryKey: STUDENT_KEY,
    queryFn: async () => {
      const { data } = await getSupabase()
        .rpc("live_student_state", { p_session: known()?.room.id })
        .throwOnError();
      return mergeStudentState(known(), data as unknown as LiveStudentState | null);
    },
    refetchInterval: ({ state: { data } }) => (!data || isListening ? LIVE_STUDENT_POLL_MS : LIVE_FALLBACK_POLL_MS),
    refetchOnWindowFocus: "always",
  });

  const submit = useMutation({
    mutationFn: sendAnswer,
    retry: LIVE_SUBMIT_RETRIES,
    onSuccess: ({ status }, { liveQuestionId, answer }) => {
      if (status === "recorded") {
        queryClient.setQueryData<LiveStudentState | null>(
          STUDENT_KEY,
          (state) => state && mergeStudentState(state, { room: state.room, mine: { liveQuestionId, answer } }),
        );
      }
      refresh();
    },
  });
  return { state, submit };
}

/** The exercises of a self-paced class; read again whenever the room changes, as when answers are shown. */
export function useStudentWork({ id, version }: LiveRoom) {
  return useQuery({
    queryKey: ["live", "work", id, version],
    queryFn: async () => {
      const { data } = await getSupabase().rpc("live_student_work", { p_session: id }).throwOnError();
      return toStudentExercises(data as unknown as LiveWorkQuestion[]);
    },
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
}

/** Submits one whole exercise of a self-paced class. */
export function useSubmitExercise(sessionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // Every request keeps its id over the retries, so nothing is stored twice.
    mutationFn: async (requests: LiveAnswerRequest[]) => {
      const results = await Promise.all(requests.map(sendAnswer));
      return results.every((r) => r.status !== "closed");
    },
    retry: LIVE_SUBMIT_RETRIES,
    // Stays pending until the page shows the exercise as submitted.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["live", "work", sessionId] }),
  });
}
