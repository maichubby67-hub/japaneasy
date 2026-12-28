"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { FLASHCARD_SWIPE_PX, FLASHCARD_TAP_PX } from "@/constants/app";
import { FLASHCARD } from "@/constants/labels.vi";

export type Side = "left" | "right";

/** Dragged pixels per degree of tilt. */
const TILT_PX = 28;
const LEAVE: Record<Side, CSSProperties> = {
  left: { "--swipe-x": "-120%", "--swipe-turn": "-14deg" } as CSSProperties,
  right: { "--swipe-x": "120%", "--swipe-turn": "14deg" } as CSSProperties,
};

/** One card: a tap turns it, a drag to a side swipes it. */
export function SwipeCard({
  front,
  back,
  turned,
  leaving,
  onTurn,
  onSwipe,
}: {
  front: ReactNode;
  back: ReactNode;
  turned: boolean;
  leaving: Side | null;
  onTurn: () => void;
  onSwipe: (side: Side) => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  // Every new card takes the focus, so the space bar turns it and not the button pressed before.
  useEffect(() => card.current?.focus({ preventScroll: true }), []);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const shown = leaving ? (leaving === "right" ? FLASHCARD_SWIPE_PX : -FLASHCARD_SWIPE_PX) : (dragged ?? 0);
  const strength = (side: Side) =>
    Math.min(1, Math.max(0, (side === "right" ? shown : -shown) / FLASHCARD_SWIPE_PX));

  function release(e: PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const x = e.clientX - start.current.x;
    const y = e.clientY - start.current.y;
    start.current = null;
    setDragged(null);
    if (Math.abs(x) > FLASHCARD_SWIPE_PX) onSwipe(x > 0 ? "right" : "left");
    else if (Math.hypot(x, y) < FLASHCARD_TAP_PX) onTurn();
  }

  const face =
    "face panel col-start-1 row-start-1 flex min-h-[15rem] flex-col items-center justify-center gap-3 px-4 py-6 text-center md:px-7";
  return (
    <div className="[perspective:1400px]">
      <div
        ref={card}
        role="button"
        tabIndex={0}
        aria-label={FLASHCARD.turnCard}
        className="swipe-card relative rounded-[18px] outline-offset-2 outline-[color:var(--pick-line)] focus-visible:outline-2"
        data-state={leaving ?? (dragged === null ? undefined : "dragging")}
        style={
          leaving
            ? LEAVE[leaving]
            : ({ "--swipe-x": `${shown}px`, "--swipe-turn": `${shown / TILT_PX}deg` } as CSSProperties)
        }
        onPointerDown={(e) => {
          if (leaving) return;
          start.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (start.current) setDragged(e.clientX - start.current.x);
        }}
        onPointerUp={release}
        onPointerCancel={() => {
          start.current = null;
          setDragged(null);
        }}
      >
        {(["left", "right"] as const).map((side) => (
          <span
            key={side}
            aria-hidden
            className={`chip pointer-events-none absolute top-4 z-10 ${side === "right" ? "right-4 bg-good" : "left-4 bg-bad"}`}
            style={{ opacity: strength(side) }}
          >
            {side === "right" ? FLASHCARD.know : FLASHCARD.again}
          </span>
        ))}
        <div className={`flip grid grid-cols-1 ${turned ? "is-flipped" : ""}`}>
          <div
            aria-hidden={turned}
            className={face}
          >
            {front}
          </div>
          <div
            aria-hidden={!turned}
            className={`${face} face-back`}
          >
            {back}
          </div>
        </div>
      </div>
    </div>
  );
}
