"use client";

import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { EXAM_STORAGE_KEYS, FLASHCARD_SAVE_DELAY_MS, WORKBOOK_IMAGE_BUCKET, WORKBOOK_IMAGE_LINK_SECONDS, WORKBOOK_IMAGE_STALE_MS } from "@/constants/app";
import {
  CardStatsSchema,
  DECKS,
  DeckSchema,
  deckTotals,
  kanjiPictures,
  QuizSchema,
  type CardStats,
  type Deck,
  type KanjiCard,
  type Quiz,
} from "@/domain/flashcards";
import { getSupabase } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";
import { workbookImagePath } from "@/lib/workbooks";

export interface DeckRecord {
  stats: CardStats;
  bestScore: number | null;
}
export type LessonRecords = Record<Deck, DeckRecord>;

const EMPTY: DeckRecord = { stats: {}, bestScore: null };

const toRecord = (row: Tables<"flashcard_progress"> | undefined): DeckRecord =>
  row ? { stats: CardStatsSchema.catch({}).parse(row.cards), bestScore: row.best_score } : EMPTY;

const recordsQuery = (studentId: string, lesson: number) =>
  queryOptions({
    queryKey: ["flashcards", studentId, lesson],
    queryFn: async (): Promise<LessonRecords> => {
      const { data } = await getSupabase()
        .from("flashcard_progress")
        .select("*")
        .eq("student_id", studentId)
        .eq("lesson", lesson)
        .throwOnError();
      return { vocab: toRecord(data.find((r) => r.deck === "vocab")), kanji: toRecord(data.find((r) => r.deck === "kanji")) };
    },
    // While the page is open it knows better than the server, which hears of a swipe a moment later.
    staleTime: Infinity,
  });
export { recordsQuery as flashcardRecordsQuery };

const overviewKey = (studentId: string) => ["flashcards", studentId, "overview"];

/** The decks a student has started, by lesson. */
export const flashcardOverviewQuery = (studentId: string) =>
  queryOptions({
    queryKey: overviewKey(studentId),
    queryFn: async () => {
      const { data } = await getSupabase()
        .from("flashcard_progress")
        .select("lesson, deck, known, total")
        .eq("student_id", studentId)
        .throwOnError();
      return new Map(
        data.map(({ lesson }) => [
          lesson,
          DECKS.flatMap((deck) => data.find((r) => r.lesson === lesson && r.deck === deck) ?? []).map((r) => ({
            deck: DeckSchema.parse(r.deck),
            known: r.known,
            total: r.total,
          })),
        ]),
      );
    },
  });

/** Lessons that have flashcards, in lesson order. */
export const flashcardLessonsQuery = queryOptions({
  queryKey: ["workbooks", "flashcard-lessons"],
  queryFn: async () => {
    const { data } = await getSupabase()
      .from("workbooks")
      .select("lesson, title:outline->>title")
      .not("content->flashcards", "is", null)
      .order("lesson")
      .throwOnError();
    return data;
  },
});

/**
 * Save one deck a moment after the last change, and at once when the page is
 * left. Saves of a deck follow each other, so an old one never lands last.
 */
export function useDeckSaver(studentId: string, lesson: number, deck: Deck, ids: readonly string[]) {
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState(false);
  const waiting = useRef<DeckRecord | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sending = useRef<Promise<void>>(Promise.resolve());

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    sending.current = sending.current.then(async () => {
      const record = waiting.current;
      if (!record) return;
      waiting.current = null;
      const { error } = await getSupabase()
        .from("flashcard_progress")
        .upsert({
          student_id: studentId,
          lesson,
          deck,
          ...deckTotals(ids, record.stats),
          best_score: record.bestScore,
          cards: record.stats,
          updated_at: new Date().toISOString(),
        });
      if (!error) void queryClient.invalidateQueries({ queryKey: overviewKey(studentId) });
      // Sent again with the next change, unless a newer one is already waiting.
      if (error) waiting.current ??= record;
      setFailed(Boolean(error));
    });
  }, [deck, ids, lesson, queryClient, studentId]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  const save = useCallback(
    (record: DeckRecord) => {
      waiting.current = record;
      queryClient.setQueryData(recordsQuery(studentId, lesson).queryKey, (old) => old && { ...old, [deck]: record });
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, FLASHCARD_SAVE_DELAY_MS);
    },
    [deck, flush, lesson, queryClient, studentId],
  );
  return { save, failed };
}

/** Links to the pictures of a kanji deck, asked for together, by picture path. */
export const kanjiPicturesQuery = (cards: readonly KanjiCard[]) => {
  const sources = cards.flatMap((c) => kanjiPictures(c).map((p) => p.src));
  return queryOptions({
    queryKey: ["workbook-image", "flashcards", sources],
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .storage.from(WORKBOOK_IMAGE_BUCKET)
        .createSignedUrls(sources.map(workbookImagePath), WORKBOOK_IMAGE_LINK_SECONDS);
      if (error) throw error;
      return new Map(data.flatMap((d, i) => (d.signedUrl ? [[sources[i], d.signedUrl] as const] : [])));
    },
    staleTime: WORKBOOK_IMAGE_STALE_MS,
    enabled: sources.length > 0,
    throwOnError: false,
  });
};

/* ---------- An exercise left halfway, kept in this browser ---------- */

const quizKey = (studentId: string, workbookId: string) =>
  `${EXAM_STORAGE_KEYS.flashcardQuizPrefix}${studentId}:${workbookId}`;

/** Null when there is none, or when it asks for words the lesson no longer has. */
export function loadQuiz(studentId: string, workbookId: string, ids: readonly string[]): Quiz | null {
  try {
    const quiz = QuizSchema.parse(JSON.parse(localStorage.getItem(quizKey(studentId, workbookId)) ?? "null"));
    const known = new Set(ids);
    return quiz.questions.every((q) => [q.id, ...(q.choices ?? [])].every((id) => known.has(id))) ? quiz : null;
  } catch {
    return null;
  }
}

export function storeQuiz(studentId: string, workbookId: string, quiz: Quiz | null) {
  const key = quizKey(studentId, workbookId);
  if (quiz) localStorage.setItem(key, JSON.stringify(quiz));
  else localStorage.removeItem(key);
}

/* ---------- The teacher's view ---------- */

export interface FlashcardStudent {
  id: string;
  name: string;
  decks: Record<Deck, (DeckRecord & { known: number; total: number }) | null>;
  flips: number;
  updatedAt: string;
}

/** Students who opened the flashcards of a lesson; row level security keeps it to the teacher's own classes. */
async function loadFlashcardStudents(lesson: number): Promise<FlashcardStudent[]> {
  const supabase = getSupabase();
  const [{ data: rows }, { data: students }] = await Promise.all([
    supabase.from("flashcard_progress").select("*").eq("lesson", lesson).throwOnError(),
    supabase.from("profiles").select("id, full_name, email").eq("role", "student").order("full_name").throwOnError(),
  ]);
  return students.flatMap(({ id, full_name, email }) => {
    const own = rows.filter((r) => r.student_id === id);
    if (own.length === 0) return [];
    const [vocab, kanji] = DECKS.map((deck) => {
      const row = own.find((r) => r.deck === deck);
      return row ? { ...toRecord(row), known: row.known, total: row.total } : null;
    });
    return [
      {
        id,
        name: full_name || email,
        decks: { vocab, kanji },
        flips: own.reduce((sum, r) => sum + r.flips, 0),
        updatedAt: own.map((r) => r.updated_at).reduce((a, b) => (a > b ? a : b)),
      },
    ];
  });
}

export const flashcardStudentsQuery = (lesson: number) =>
  queryOptions({ queryKey: ["flashcard-students", lesson], queryFn: () => loadFlashcardStudents(lesson) });

/** The lesson someone studied last, where the teacher's view opens. */
export const lastFlashcardLessonQuery = queryOptions({
  queryKey: ["flashcard-students", "last-lesson"],
  queryFn: async () => {
    const { data } = await getSupabase()
      .from("flashcard_progress")
      .select("lesson")
      .order("updated_at", { ascending: false })
      .limit(1)
      .throwOnError();
    return data.at(0)?.lesson ?? null;
  },
});
