"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ProgressBar } from "@/components/exams/ProgressBar";
import { FLASHCARD_PART } from "@/constants/app";
import { FLASHCARD } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { DECKS, deckTotals, type Flashcards } from "@/domain/flashcards";
import { flashcardRecordsQuery } from "@/lib/flashcards";

/** The flashcards among the parts of a lesson, with how many are known. */
export function FlashcardTile({
  workbook,
  flashcards,
  studentId,
}: {
  workbook: { id: string; lesson: number };
  flashcards: Flashcards;
  studentId: string;
}) {
  const { data: records } = useQuery(flashcardRecordsQuery(studentId, workbook.lesson));
  const decks = DECKS.filter((deck) => flashcards[deck].length > 0).map((deck) => ({
    deck,
    ...deckTotals(
      flashcards[deck].map((c) => c.id),
      records?.[deck].stats ?? {},
    ),
  }));
  return (
    <li className="panel flex flex-col gap-3 p-5">
      <h2 className="font-head text-2xl">{FLASHCARD.title}</h2>
      <ProgressBar
        value={decks.reduce((sum, d) => sum + d.known, 0)}
        total={decks.reduce((sum, d) => sum + d.total, 0)}
      />
      <p className="text-sm">
        {decks.map((d) => FLASHCARD.deckKnown(FLASHCARD.decks[d.deck], d.known, d.total)).join(" · ")}
      </p>
      <Link
        href={ROUTES.workbookPart(workbook.id, FLASHCARD_PART)}
        className="pill mt-auto self-start bg-primary"
      >
        {FLASHCARD.open}
      </Link>
    </li>
  );
}
