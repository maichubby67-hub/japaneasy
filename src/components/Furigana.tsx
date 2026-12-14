/** Renders kanji with its reading using <ruby>, from structured data. */
export function Furigana({ kanji, kana }: { kanji: string; kana: string }) {
  return (
    <ruby>
      {kanji}
      <rt>{kana}</rt>
    </ruby>
  );
}
