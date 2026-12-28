"use client";

import { ArrowLeft, ArrowRight, Undo2 } from "lucide-react";
import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { FLASHCARD_LEAVE_MS } from "@/constants/app";
import { FLASHCARD } from "@/constants/labels.vi";
import { countFlip, openDeck, restartDeck, statOf, swipe, undoSwipe, type DeckState } from "@/domain/flashcards";
import type { DeckRecord } from "@/lib/flashcards";
import { SwipeCard, type Side } from "./SwipeCard";

/** Learn a deck: turn, swipe right when known, left to see it again. */
export function DeckView<T extends { id: string }>({
  cards,
  record,
  saveFailed,
  onChange,
  front,
  back,
  exercise,
}: {
  cards: readonly T[];
  record: DeckRecord;
  saveFailed: boolean;
  onChange: (record: DeckRecord) => void;
  front: (card: T) => ReactNode;
  back: (card: T) => ReactNode;
  /** The way to the exercise, closed until every card is known. */
  exercise?: (state: { className: string; disabled: boolean }) => ReactNode;
}) {
  const ids = cards.map((c) => c.id);
  const [state, setState] = useState<DeckState>(() => openDeck(ids, record.stats));
  const [turned, setTurned] = useState(false);
  const [leaving, setLeaving] = useState<Side | null>(null);
  /** Grows with every card shown, so a card that comes straight back starts on its front. */
  const [turn, setTurn] = useState(0);

  const card = cards.find((c) => c.id === state.queue[0]);

  function change(next: DeckState) {
    setState(next);
    onChange({ ...record, stats: next.stats });
  }
  function showNext(next: DeckState) {
    change(next);
    setTurned(false);
    setLeaving(null);
    setTurn((n) => n + 1);
  }
  function turnCard() {
    if (leaving) return;
    if (!turned) change(countFlip(state));
    setTurned(!turned);
  }
  function leave(side: Side) {
    if (card && !leaving) setLeaving(side);
  }

  const settle = useEffectEvent((side: Side) => showNext(swipe(state, side === "right")));
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => settle(leaving), FLASHCARD_LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!card || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    const onControl = e.target instanceof Element && e.target.closest("a, button, input, select, textarea") !== null;
    if (e.key === "ArrowRight") leave("right");
    else if (e.key === "ArrowLeft") leave("left");
    else if ((e.key === " " || e.key === "Enter") && !onControl) turnCard();
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const stat = card && statOf(state.stats, card.id);
  return (
    <div className="space-y-4">
      {card && stat ? (
        <>
          <SwipeCard
            key={turn}
            front={front(card)}
            back={back(card)}
            turned={turned}
            leaving={leaving}
            onTurn={turnCard}
            onSwipe={leave}
          />
          <div className="panel space-y-3 p-3 md:p-4">
            <div className="grid grid-cols-[1fr_auto_1fr] gap-2.5">
              <button
                type="button"
                className="pill justify-center bg-bad"
                onClick={() => leave("left")}
              >
                <ArrowLeft
                  aria-hidden
                  size={18}
                />
                {FLASHCARD.again}
              </button>
              <button
                type="button"
                className="pill justify-center bg-surface"
                onClick={turnCard}
              >
                {FLASHCARD.turn}
              </button>
              <button
                type="button"
                className="pill justify-center bg-good"
                onClick={() => leave("right")}
              >
                {FLASHCARD.know}
                <ArrowRight
                  aria-hidden
                  size={18}
                />
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-muted">{FLASHCARD.counts(stat.flips, stat.again)}</span>
              <button
                type="button"
                className="pill bg-surface text-sm"
                disabled={!state.last || leaving !== null}
                onClick={() => showNext(undoSwipe(state))}
              >
                <Undo2
                  aria-hidden
                  size={16}
                />
                {FLASHCARD.undo}
              </button>
            </div>
            {exercise && (
              <div className="flex flex-wrap items-center gap-3 border-t border-[color:var(--line)] pt-3">
                {exercise({ className: "pill bg-primary", disabled: true })}
                <span className="text-muted">{FLASHCARD.exerciseLocked}</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="panel space-y-4 p-8 text-center">
          <h2 className="font-head text-fluid-h2">{FLASHCARD.allKnown}</h2>
          {record.bestScore !== null && <p>{FLASHCARD.best(record.bestScore)}</p>}
          <div className="flex flex-wrap justify-center gap-2.5">
            {exercise?.({ className: "pill bg-primary", disabled: false })}
            <button
              type="button"
              className="pill bg-surface"
              onClick={() => showNext(restartDeck(ids, state))}
            >
              {FLASHCARD.restart}
            </button>
          </div>
        </div>
      )}
      {saveFailed && (
        <p
          role="alert"
          className="panel px-4 py-2"
        >
          {FLASHCARD.saveFailed}
        </p>
      )}
    </div>
  );
}
