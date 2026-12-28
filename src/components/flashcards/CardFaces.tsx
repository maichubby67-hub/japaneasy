import Image from "next/image";
import { JaText } from "@/components/exams/JaText";
import { LONG_WORD_LENGTH } from "@/constants/app";
import { FLASHCARD } from "@/constants/labels.vi";
import type { KanjiCard, Picture, VocabCard } from "@/domain/flashcards";

export function VocabFront({ card }: { card: VocabCard }) {
  const size = card.kana.length > LONG_WORD_LENGTH ? "text-[clamp(1.5rem,5vw,2.4rem)]" : "text-[clamp(2.1rem,8.5vw,4.25rem)]";
  return (
    <p className={`font-medium leading-normal [overflow-wrap:anywhere] ${size}`}>
      <JaText text={card.front} />
    </p>
  );
}

export function VocabBack({ card }: { card: VocabCard }) {
  return (
    <>
      <p className="font-head text-[clamp(1.6rem,5vw,2.4rem)] leading-tight">{card.vi}</p>
      <p className="text-[clamp(1.2rem,3.4vw,1.55rem)] leading-loose">
        <JaText text={card.example} />
      </p>
      <p className="text-muted">{card.exampleVi}</p>
    </>
  );
}

function BookPicture({ picture, url, alt, className = "" }: { picture: Picture; url?: string; alt: string; className?: string }) {
  if (!url) {
    return (
      <div
        className={`w-full ${className}`}
        style={{ aspectRatio: `${picture.width} / ${picture.height}` }}
      />
    );
  }
  return (
    <Image
      src={url}
      width={picture.width}
      height={picture.height}
      alt={alt}
      unoptimized
      draggable={false}
      className={`h-auto w-full rounded-lg ${className}`}
    />
  );
}

/** The book's own row: the character, its picture and the explanation. */
export function KanjiFront({ card, links }: { card: KanjiCard; links?: ReadonlyMap<string, string> }) {
  const { character, picture, text } = card.images;
  return (
    <div className="grid w-full grid-cols-[36fr_64fr] items-center gap-1.5 md:grid-cols-[23fr_41fr_36fr]">
      <BookPicture
        picture={character}
        url={links?.get(character.src)}
        alt={card.id}
      />
      <BookPicture
        picture={picture}
        url={links?.get(picture.src)}
        alt={FLASHCARD.picture(card.id)}
      />
      <BookPicture
        picture={text}
        url={links?.get(text.src)}
        alt={FLASHCARD.explanation(card.id)}
        className="max-md:col-span-2"
      />
    </div>
  );
}

export function KanjiBack({ card }: { card: KanjiCard }) {
  return (
    <div className="w-full space-y-3 self-start text-left">
      <p className="flex flex-wrap items-baseline gap-x-4 font-head text-[clamp(1.6rem,5vw,2.4rem)] leading-tight">
        <span lang="ja">{card.id}</span>
        {card.hanViet}
        <span className="text-[0.62em] text-muted">{card.vi}</span>
      </p>
      {card.readings.map((group) => (
        <div
          key={`${group.name} ${group.reading}`}
          className="grid gap-x-4 border-t border-[color:var(--line)] pt-2 md:grid-cols-[6.5rem_minmax(0,1fr)]"
        >
          <p className="flex items-baseline gap-2 font-bold md:block">
            <span className="block text-sm">{group.name}</span>
            <span
              lang="ja"
              className="block text-xl"
            >
              {group.reading}
            </span>
          </p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-x-4 md:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
            {group.words.map((word) => (
              <li
                key={word.ja}
                className="flex flex-col md:flex-row md:items-end md:gap-2.5"
              >
                <JaText
                  text={word.ja}
                  className="shrink-0 whitespace-nowrap text-xl leading-loose"
                />
                <span className="text-sm text-muted md:pb-1.5">{word.vi}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
