"use client";

import { ChevronLeft, ChevronRight, RotateCcw, Check, Volume2 } from "lucide-react";
import { useState } from "react";
import { L } from "@/constants/labels.vi";
import { VOCAB } from "@/data/mock";
import { Furigana } from "./Furigana";
import { Mascot } from "./Mascot";
import { Ribbon } from "./Ribbon";

export function Flashcards() {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const card = VOCAB[i];

  function go(delta: number) {
    setFlipped(false);
    setI((prev) => (prev + delta + VOCAB.length) % VOCAB.length);
  }
  function mark(isKnown: boolean) {
    setKnown((prev) => {
      const next = new Set(prev);
      if (isKnown) next.add(card.word);
      else next.delete(card.word);
      return next;
    });
    go(1);
  }

  return (
    <div className="space-y-5">
      <Ribbon n={1}>{L.flashTitle}</Ribbon>
      <div className="flex items-center justify-between font-bold">
        <span>{L.flashCount(i + 1, VOCAB.length)}</span>
        <span>{L.flashKnown(known.size, VOCAB.length)}</span>
      </div>

      <div className="relative mx-auto max-w-xl [perspective:1200px]">
        <Mascot
          pose="peek"
          size={72}
          className="absolute -top-8 -right-4 z-10"
        />
        <button
          type="button"
          aria-label={L.flashFlip}
          onClick={() => setFlipped((f) => !f)}
          className={`flip relative block h-72 w-full ${flipped ? "is-flipped" : ""}`}
        >
          <div className="face sticker absolute inset-0 flex flex-col items-center justify-center gap-2 p-6">
            <span
              lang="ja"
              className="font-jp text-6xl"
            >
              <Furigana
                kanji={card.kanji}
                kana={card.kana}
              />
            </span>
            <span className="text-sm opacity-70">{L.flashFlip}</span>
          </div>
          <div className="face face-back sticker absolute inset-0 flex flex-col items-center justify-center gap-2 bg-stripe p-6 text-center">
            <span className="font-head text-3xl font-bold">{card.meaningVi}</span>
            <span className="rounded-full border-[3px] border-ink bg-surface px-3 text-sm font-bold">
              {L.flashHanViet}: {card.hanViet}
            </span>
            <span
              lang="ja"
              className="mt-2 text-xl"
            >
              {card.example}
            </span>
            <span className="text-sm">{card.exampleVi}</span>
          </div>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          className="pill bg-surface"
          aria-label={L.flashPrev}
          onClick={() => go(-1)}
        >
          <ChevronLeft aria-hidden />
        </button>
        <button
          type="button"
          className="pill bg-bad"
          onClick={() => mark(false)}
        >
          <RotateCcw
            size={18}
            aria-hidden
          />
          {L.flashAgain}
        </button>
        <button
          type="button"
          className="pill bg-good"
          onClick={() => mark(true)}
        >
          <Check
            size={18}
            aria-hidden
          />
          {L.flashKnow}
        </button>
        <button
          type="button"
          className="pill bg-surface"
          aria-label={L.flashNext}
          onClick={() => go(1)}
        >
          <ChevronRight aria-hidden />
        </button>
        <button
          type="button"
          className="pill bg-surface"
          disabled
          title={L.flashAudioSoon}
          aria-label={L.flashAudioSoon}
        >
          <Volume2 aria-hidden />
        </button>
      </div>
    </div>
  );
}
