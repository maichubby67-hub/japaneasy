/**
 * Japanese text with furigana stored as plain data, rendered with <ruby>.
 *
 * Notation:
 *   {漢字|かんじ}  a base text with its reading
 *   [[...]]        an underlined span (e.g. the word a kanji question asks about)
 *
 * Example: "[[{見|み}ます]]" or "{毎月|まいつき}、{映画|えいが}を[[見ます]]。"
 */
export interface FuriganaSegment {
  text: string;
  reading?: string;
  underline?: boolean;
}

const TOKEN = /\[\[|\]\]|\{([^{}|]+)\|([^{}|]+)\}/gu;

export function parseFurigana(source: string): FuriganaSegment[] {
  const segments: FuriganaSegment[] = [];
  let underline = false;
  let last = 0;
  const pushText = (text: string) => {
    if (text) segments.push(underline ? { text, underline } : { text });
  };
  for (const m of source.matchAll(TOKEN)) {
    pushText(source.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[0] === "[[") underline = true;
    else if (m[0] === "]]") underline = false;
    else
      segments.push(
        underline ? { text: m[1], reading: m[2], underline } : { text: m[1], reading: m[2] },
      );
  }
  pushText(source.slice(last));
  return segments;
}

/** The text without readings or underline marks, e.g. for answers and aria labels. */
export function plainText(source: string): string {
  return parseFurigana(source)
    .map((s) => s.text)
    .join("");
}
