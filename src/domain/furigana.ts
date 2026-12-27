/**
 * Japanese text with reading help stored as plain data, rendered with <ruby>.
 *
 * Notation:
 *   {漢字|かんじ}          a base text with its reading
 *   《{食|た}べます|tabemasu》  a word with its romaji
 *   [[...]]                an underlined span (e.g. the word a kanji question asks about)
 *
 * Example: "[[{見|み}ます]]" or "{毎月|まいつき}、{映画|えいが}を[[見ます]]。"
 */
export interface FuriganaSegment {
  text: string;
  reading?: string;
  underline?: boolean;
}

/** Segments that share one romaji line; words without romaji come as they are. */
export interface FuriganaWord {
  segments: FuriganaSegment[];
  romaji?: string;
}

const TOKEN = /\[\[|\]\]|《|\|([^|《》{}]+)》|\{([^{}|]+)\|([^{}|]+)\}/gu;

export function parseWords(source: string): FuriganaWord[] {
  const words: FuriganaWord[] = [];
  let segments: FuriganaSegment[] = [];
  let underline = false;
  let last = 0;
  const push = (segment: FuriganaSegment) => {
    if (segment.text) segments.push(underline ? { ...segment, underline } : segment);
  };
  const endWord = (romaji?: string) => {
    if (segments.length > 0) words.push(romaji ? { segments, romaji } : { segments });
    segments = [];
  };
  for (const m of source.matchAll(TOKEN)) {
    push({ text: source.slice(last, m.index) });
    last = m.index + m[0].length;
    if (m[0] === "[[") underline = true;
    else if (m[0] === "]]") underline = false;
    else if (m[0] === "《") endWord();
    else if (m[1]) endWord(m[1]);
    else push({ text: m[2], reading: m[3] });
  }
  push({ text: source.slice(last) });
  endWord();
  return words;
}

export function parseFurigana(source: string): FuriganaSegment[] {
  return parseWords(source).flatMap((w) => w.segments);
}

/** The text without readings, romaji or underline marks, e.g. for answers and aria labels. */
export function plainText(source: string): string {
  return parseFurigana(source)
    .map((s) => s.text)
    .join("");
}
