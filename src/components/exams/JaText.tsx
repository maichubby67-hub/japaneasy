import { parseWords, type FuriganaSegment, type FuriganaWord } from "@/domain/furigana";

function Segment({ segment }: { segment: FuriganaSegment }) {
  const content = segment.reading ? (
    <ruby lang="ja">
      {segment.text}
      <rt>{segment.reading}</rt>
    </ruby>
  ) : (
    segment.text
  );
  return <span className={segment.underline ? "underline decoration-2 underline-offset-4" : undefined}>{content}</span>;
}

const CLOSING = /^[、。，．！？」』）]+/u;

/** Words with romaji keep the punctuation after them, so a line never starts with "。". */
function withPunctuation(words: FuriganaWord[]): (FuriganaWord & { after?: string })[] {
  const closing = words.map((word, i) => {
    const [first] = word.segments;
    return i > 0 && words[i - 1].romaji && !word.romaji && !first.reading ? (CLOSING.exec(first.text)?.[0] ?? "") : "";
  });
  return words.map((word, i) => {
    const [first, ...rest] = word.segments;
    return {
      ...word,
      segments: [{ ...first, text: first.text.slice(closing[i].length) }, ...rest],
      after: closing[i + 1],
    };
  });
}

/**
 * Text in furigana notation, rendered with <ruby>, underlines and romaji below
 * the words that have it. `mixed` is for Vietnamese text with some Japanese in it.
 */
export function JaText({ text, className = "", mixed = false }: { text: string; className?: string; mixed?: boolean }) {
  return (
    <span
      lang={mixed ? undefined : "ja"}
      className={className}
    >
      {withPunctuation(parseWords(text)).map(({ segments, romaji, after }, w) => {
        const base = segments.map((segment, i) => (
          <Segment
            key={i}
            segment={segment}
          />
        ));
        if (!romaji) return <span key={w}>{base}</span>;
        return (
          <span
            key={w}
            className="whitespace-nowrap"
          >
            <span className="ja-word">
              <span lang="ja">{base}</span>
              <span
                aria-hidden
                lang="ja-Latn"
                className="ja-romaji text-muted"
              >
                {romaji}
              </span>
            </span>
            {after}
          </span>
        );
      })}
    </span>
  );
}
