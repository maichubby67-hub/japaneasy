import { JaText } from "@/components/exams/JaText";
import { FLASHCARD } from "@/constants/labels.vi";
import { deckTotals, hardestFirst, statOf, type CardStats, type Deck, type Flashcards } from "@/domain/flashcards";

const STATE_TONE = { known: "bg-good", again: "bg-bad", new: "bg-surface" };

/** Every card of a deck with its counts, the hardest first. */
export function CardTable({ deck, flashcards, stats }: { deck: Deck; flashcards: Flashcards; stats: CardStats }) {
  const cards =
    deck === "vocab"
      ? flashcards.vocab.map((c) => ({ id: c.id, word: c.front, meaning: c.vi }))
      : flashcards.kanji.map((c) => ({ id: c.id, word: c.id, meaning: `${c.hanViet}, ${c.vi}` }));
  const { known, total, flips } = deckTotals(
    cards.map((c) => c.id),
    stats,
  );
  const { columns } = FLASHCARD;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-head text-2xl">{FLASHCARD.decks[deck]}</h2>
        <p>
          <span className="font-bold">{FLASHCARD.known(known, total)}</span> · {FLASHCARD.flips(flips)}
        </p>
      </div>
      <table className="w-full text-left">
        <thead className="text-sm text-muted">
          <tr>
            <th className="py-2 pr-3">{columns.word}</th>
            <th className="py-2 pr-3">{columns.meaning}</th>
            <th className="py-2 pr-3 text-center">{columns.flips}</th>
            <th className="py-2 pr-3 text-center">{columns.again}</th>
            <th className="py-2">{columns.state}</th>
          </tr>
        </thead>
        <tbody>
          {hardestFirst(cards, stats).map(({ id, word, meaning }) => {
            const stat = statOf(stats, id);
            const state = stat.known ? "known" : stat.again > 0 ? "again" : "new";
            return (
              <tr
                key={id}
                className="border-t border-[color:var(--line)]"
              >
                <td className="py-1.5 pr-3 leading-loose md:text-lg">
                  <JaText text={word} />
                </td>
                <td className="py-1.5 pr-3 max-md:text-sm">{meaning}</td>
                <td className="py-1.5 pr-3 text-center">{stat.flips}</td>
                <td className="py-1.5 pr-3 text-center">{stat.again}</td>
                <td className="py-1.5">
                  <span className={`chip ${STATE_TONE[state]} max-md:text-xs`}>{FLASHCARD.cardState[state]}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
