import { parseFurigana } from "@/domain/furigana";

/** Japanese text from furigana notation, rendered with <ruby> and underlines. */
export function JaText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span
      lang="ja"
      className={className}
    >
      {parseFurigana(text).map((seg, i) => {
        const content = seg.reading ? (
          <ruby>
            {seg.text}
            <rt>{seg.reading}</rt>
          </ruby>
        ) : (
          seg.text
        );
        return seg.underline ? (
          <span
            key={i}
            className="underline decoration-2 underline-offset-4"
          >
            {content}
          </span>
        ) : (
          <span key={i}>{content}</span>
        );
      })}
    </span>
  );
}
