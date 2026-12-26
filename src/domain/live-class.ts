// Live classroom: what the server sends, how late or repeated messages are
// merged, and what the teacher's main button does next.
import { z } from "zod";
import { LIVE_ANSWER_MAX_BOXES, LIVE_ANSWER_MAX_LENGTH } from "@/constants/app";
import { toPublicItem } from "./homework-exercises";
import type { Question } from "./types";
import { blankKeyText, itemBlanks, type WorkbookGroup, type WorkbookItem } from "./workbook";

/** One question with what surrounds it in its exercise: a group that holds a single item. */
export type LiveContent = WorkbookGroup;

export type LiveStatus = "waiting" | "active" | "paused" | "completed" | "closed";
export type LiveQuestionState = "pending" | "open" | "closed" | "revealed";

/** The complete state every message carries. Answers are blank until the question is revealed. */
export interface LiveRoom {
  id: string;
  /** Grows with every change, so an older message is recognised and ignored. */
  version: number;
  status: LiveStatus;
  count: number;
  question: { id: string; position: number; state: LiveQuestionState; content: LiveContent } | null;
}

/** The index of a choice, or one text per answer box. */
export type LiveAnswerValue = number | string[];

export interface LiveStudentState {
  room: LiveRoom;
  /** What this student submitted for the current question. */
  mine: { liveQuestionId: string; answer: LiveAnswerValue } | null;
}

export interface LiveAnswerRow {
  liveQuestionId: string;
  studentId: string;
  answer: LiveAnswerValue;
  score: number;
  maxScore: number;
}

export interface LiveTeacherState {
  room: LiveRoom;
  questions: { id: string; state: LiveQuestionState }[];
  /** Student ids heard from recently. */
  connected: string[];
  /** Answers to the current question. */
  answers: LiveAnswerRow[];
}

/** Contract of the `live-answer` Edge Function. The score is not returned: it shows after the reveal. */
export const LiveAnswerRequestSchema = z.object({
  /** Made once per question by the student's page; sending it again stores nothing new. */
  id: z.uuid(),
  liveQuestionId: z.uuid(),
  answer: z.union([
    z.number().int().nonnegative(),
    z.array(z.string().max(LIVE_ANSWER_MAX_LENGTH)).min(1).max(LIVE_ANSWER_MAX_BOXES),
  ]),
});
export type LiveAnswerRequest = z.input<typeof LiveAnswerRequestSchema>;
export interface LiveAnswerResponse {
  status: "recorded" | "already_recorded" | "closed";
}

export const isEnded = (room: LiveRoom) => room.status === "completed" || room.status === "closed";

export function toPublicContent(content: LiveContent): LiveContent {
  return { ...content, items: content.items.map(toPublicItem) };
}

/** A single bank question in the same shape as the questions of an exercise. */
export function singleQuestionContent(question: Question, title: string): LiveContent {
  const item: WorkbookItem =
    question.kind === "choice"
      ? {
          id: question.id,
          kind: "choice",
          prompt: question.prompt,
          choices: question.choices,
          correctIndex: question.correctIndex,
        }
      : {
          id: question.id,
          kind: "blanks",
          prompt: question.prompt,
          inline: false,
          blanks: [{ mode: "exact", keys: question.acceptedAnswers }],
        };
  return { id: question.id, title, ...(question.passage ? { instruction: question.passage } : {}), items: [item] };
}

/** Messages and polls can overtake each other: keep the newer state of the same class. */
export function newerRoom(known: LiveRoom | undefined, incoming: LiveRoom): LiveRoom {
  return known && known.id === incoming.id && known.version > incoming.version ? known : incoming;
}

export function mergeStudentState(
  known: LiveStudentState | null | undefined,
  incoming: LiveStudentState | null,
): LiveStudentState | null {
  if (!incoming) return null;
  const room = newerRoom(known?.room, incoming.room);
  const isCurrent = (mine: LiveStudentState["mine"] | undefined) => mine?.liveQuestionId === room.question?.id;
  const mine = [incoming.mine, known?.mine].find((m) => m && isCurrent(m)) ?? null;
  return { room, mine };
}

function mergeAnswers(known: readonly LiveAnswerRow[], incoming: readonly LiveAnswerRow[], questionId?: string) {
  const byStudent = new Map<string, LiveAnswerRow>();
  for (const row of [...known, ...incoming]) if (row.liveQuestionId === questionId) byStudent.set(row.studentId, row);
  return [...byStudent.values()];
}

/** Answers are only ever added, so the ones of both sides count. */
export function mergeTeacherState(known: LiveTeacherState | undefined, incoming: LiveTeacherState): LiveTeacherState {
  if (!known || known.room.id !== incoming.room.id) return incoming;
  const room = newerRoom(known.room, incoming.room);
  return {
    room,
    questions: room === incoming.room ? incoming.questions : known.questions,
    connected: incoming.connected,
    answers: mergeAnswers(known.answers, incoming.answers, room.question?.id),
  };
}

export function withRoom(state: LiveTeacherState, incoming: LiveRoom): LiveTeacherState {
  const room = newerRoom(state.room, incoming);
  const current = room.question;
  return {
    ...state,
    room,
    questions: state.questions.map((q) => (q.id === current?.id ? { ...q, state: current.state } : q)),
    answers: mergeAnswers(state.answers, [], current?.id),
  };
}

export function withAnswer(state: LiveTeacherState, answer: LiveAnswerRow): LiveTeacherState {
  return { ...state, answers: mergeAnswers(state.answers, [answer], state.room.question?.id) };
}

export type LiveStep =
  | { action: "open" | "close" | "reveal"; questionId: string }
  | { action: "resume" | "end"; questionId?: undefined };

/** What the main button does: each question goes open, close, reveal; then the next one, then the end. */
export function nextStep({ room, questions }: LiveTeacherState, pickedId: string | null): LiveStep {
  if (room.status === "paused") return { action: "resume" };
  const picked = questions.find((q) => q.id === pickedId && q.state === "pending");
  if (picked) return { action: "open", questionId: picked.id };
  const current = room.question;
  if (current?.state === "open") return { action: "close", questionId: current.id };
  if (current?.state === "closed") return { action: "reveal", questionId: current.id };
  const from = questions.findIndex((q) => q.id === current?.id);
  const next =
    questions.slice(from + 1).find((q) => q.state === "pending") ?? questions.find((q) => q.state === "pending");
  return next ? { action: "open", questionId: next.id } : { action: "end" };
}

/** How many students picked each choice; null for questions that are typed. */
export function choiceTally(item: WorkbookItem, answers: readonly LiveAnswerRow[]): number[] | null {
  if (item.kind !== "choice") return null;
  return item.choices.map((_, i) => answers.filter((a) => a.answer === i).length);
}

/** The answer that fills every box with its key, for showing the solution. */
export function keyAnswer(item: WorkbookItem): LiveAnswerValue {
  return item.kind === "choice" ? item.correctIndex : itemBlanks(item).map(blankKeyText);
}
