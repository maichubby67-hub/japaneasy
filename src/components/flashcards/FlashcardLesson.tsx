"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ProgressBar } from "@/components/exams/ProgressBar";
import { Loading } from "@/components/lms/Loading";
import { PERCENT, WORKBOOK_KANJI_PART } from "@/constants/app";
import { EXAM, FLASHCARD } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { DECKS, deckTotals, type Deck, type Flashcards } from "@/domain/flashcards";
import type { Workbook } from "@/domain/workbook";
import { flashcardRecordsQuery, kanjiPicturesQuery, loadQuiz, storeQuiz, useDeckSaver, type DeckRecord } from "@/lib/flashcards";
import { CardTable } from "./CardTable";
import { DeckView } from "./DeckView";
import { KanjiBack, KanjiFront, VocabBack, VocabFront } from "./CardFaces";
import { WordQuiz } from "./WordQuiz";

interface LessonProps {
  workbook: Workbook;
  flashcards: Flashcards;
  studentId: string;
}

function VocabDeck({ workbook, flashcards: { vocab }, studentId, record }: LessonProps & { record: DeckRecord }) {
  const ids = useMemo(() => vocab.map((c) => c.id), [vocab]);
  const { save, failed } = useDeckSaver(studentId, workbook.lesson, "vocab", ids);
  const [isQuiz, setIsQuiz] = useState(() => loadQuiz(studentId, workbook.id, ids) !== null);
  if (isQuiz) {
    return (
      <WordQuiz
        cards={vocab}
        initial={loadQuiz(studentId, workbook.id, ids)}
        onChange={(quiz) => storeQuiz(studentId, workbook.id, quiz)}
        onScore={(score) => save({ ...record, bestScore: Math.max(record.bestScore ?? 0, score) })}
        onLeave={() => {
          storeQuiz(studentId, workbook.id, null);
          setIsQuiz(false);
        }}
      />
    );
  }
  return (
    <DeckView
      cards={vocab}
      record={record}
      saveFailed={failed}
      onChange={save}
      front={(card) => <VocabFront card={card} />}
      back={(card) => <VocabBack card={card} />}
      exercise={({ className, disabled }) => (
        <button
          type="button"
          className={className}
          disabled={disabled}
          onClick={() => setIsQuiz(true)}
        >
          {FLASHCARD.exercise}
        </button>
      )}
    />
  );
}

function KanjiDeck({ workbook, flashcards: { kanji }, studentId, record }: LessonProps & { record: DeckRecord }) {
  const ids = useMemo(() => kanji.map((c) => c.id), [kanji]);
  const { save, failed } = useDeckSaver(studentId, workbook.lesson, "kanji", ids);
  const { data: links } = useQuery(kanjiPicturesQuery(kanji));
  const hasExercise = workbook.parts.some((p) => p.id === WORKBOOK_KANJI_PART);
  return (
    <DeckView
      cards={kanji}
      record={record}
      saveFailed={failed}
      onChange={save}
      front={(card) => (
        <KanjiFront
          card={card}
          links={links}
        />
      )}
      back={(card) => <KanjiBack card={card} />}
      exercise={
        hasExercise
          ? ({ className, disabled }) =>
              disabled ? (
                <button
                  type="button"
                  className={className}
                  disabled
                >
                  {FLASHCARD.exercise}
                </button>
              ) : (
                <Link
                  href={ROUTES.workbookPart(workbook.id, WORKBOOK_KANJI_PART)}
                  className={className}
                >
                  {FLASHCARD.exercise}
                </Link>
              )
          : undefined
      }
    />
  );
}

/** The flashcards of one lesson: words, kanji, and how each card is going. */
export function FlashcardLesson({ workbook, flashcards, studentId }: LessonProps) {
  const { data: records } = useQuery(flashcardRecordsQuery(studentId, workbook.lesson));
  const [tab, setTab] = useState<Deck | "progress">("vocab");
  if (!records) return <Loading />;

  const decks = DECKS.filter((deck) => flashcards[deck].length > 0);
  const tabs = [...decks.map((id) => ({ id, label: FLASHCARD.decks[id] })), { id: "progress" as const, label: FLASHCARD.progress }];
  const lesson = { workbook, flashcards, studentId };
  const totals =
    tab === "progress"
      ? null
      : deckTotals(
          flashcards[tab].map((c) => c.id),
          records[tab].stats,
        );
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="panel flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 md:px-5">
        <div>
          <Link
            href={ROUTES.workbook(workbook.id)}
            className="flex items-center gap-1 text-sm text-muted"
          >
            <ArrowLeft
              aria-hidden
              size={16}
            />
            {EXAM.backToWorkbook}
          </Link>
          <h1 className="font-head text-fluid-h2">
            {workbook.title} · {FLASHCARD.title}
          </h1>
        </div>
        <nav
          aria-label={FLASHCARD.sections}
          className="flex gap-2"
        >
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              className="choice bg-surface px-4 py-1.5"
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        {totals && (
          <div className="flex w-full items-center gap-4 font-bold">
            <span className="shrink-0">{FLASHCARD.known(totals.known, totals.total)}</span>
            <div className="min-w-0 flex-1">
              <ProgressBar
                value={totals.known}
                total={totals.total}
              />
            </div>
            <span className="shrink-0">{FLASHCARD.percent(Math.floor((totals.known / totals.total) * PERCENT))}</span>
          </div>
        )}
      </header>
      {tab === "vocab" && (
        <VocabDeck
          {...lesson}
          record={records.vocab}
        />
      )}
      {tab === "kanji" && (
        <KanjiDeck
          {...lesson}
          record={records.kanji}
        />
      )}
      {tab === "progress" &&
        decks.map((deck) => (
          <section
            key={deck}
            className="panel p-4 md:p-5"
          >
            <CardTable
              deck={deck}
              flashcards={flashcards}
              stats={records[deck].stats}
            />
          </section>
        ))}
    </div>
  );
}
