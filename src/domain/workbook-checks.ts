import { LAST_ROMAJI_LESSON, WORKBOOK_KANJI_PART } from "@/constants/app";
import { parseFurigana, parseWords, plainText, type FuriganaWord } from "./furigana";
import {
  blankKeyLabel,
  blankKeyText,
  isBlankCorrect,
  itemBlanks,
  partItems,
  validateWorkbook,
  type Workbook,
  type WorkbookPart,
} from "./workbook";

const LEFTOVER_MARKUP = /[{}|《》]|\[\[|\]\]|<\/?[a-z]/u;
const KANJI = /[\u4e00-\u9fff々]/u;
const JAPANESE = /[ぁ-ゖァ-ヺ\u4e00-\u9fff]/u;

const hasJapanese = (w: FuriganaWord) => w.segments.some((s) => JAPANESE.test(s.text));

/** Every text of a part that a student can see, keys and notes included. */
function partTexts(part: WorkbookPart): string[] {
  return part.groups.flatMap((group) => [
    group.instruction ?? "",
    ...(group.examples ?? []),
    ...(group.wordBox ?? []).map((w) => w.text),
    ...(group.columns ?? []),
    ...group.items.flatMap((item) => [
      ...(item.kind === "table"
        ? item.cells.flatMap((c) => ("given" in c ? [c.given] : []))
        : [item.prompt, item.note ?? ""]),
      ...(item.kind === "choice" ? item.choices : []),
      ...itemBlanks(item).flatMap((b) => [b.prefix ?? "", blankKeyLabel(b)]),
    ]),
  ]);
}

/**
 * Everything a lesson file must satisfy before students see it, on top of
 * validateWorkbook: clean furigana on every kanji, romaji in the first lessons
 * only, and keys that grade as correct. Readings and romaji are filled in by
 * scripts/annotate-workbook.mjs. Empty list = ready.
 */
export function workbookProblems(wb: Workbook): string[] {
  const texts = wb.parts.flatMap(partTexts);
  const annotated = wb.parts.filter((p) => p.id !== WORKBOOK_KANJI_PART).flatMap(partTexts);
  const titles = wb.parts.flatMap((p) => [p.title, ...p.groups.map((g) => g.title)]);
  const isEarly = wb.lesson <= LAST_ROMAJI_LESSON;
  const items = wb.parts.flatMap(partItems);
  const list = (label: string, found: readonly string[]) => found.map((text) => `${label}: ${text}`);

  return [
    ...validateWorkbook(wb),
    ...list("markup", texts.filter((t) => parseFurigana(t).some((s) => LEFTOVER_MARKUP.test(s.text)))),
    ...list("no furigana", annotated.filter((t) => parseFurigana(t).some((s) => !s.reading && KANJI.test(s.text)))),
    // Titles are shown as plain text, so they hold no kanji.
    ...list("kanji in title", titles.filter((t) => KANJI.test(t))),
    ...list(
      isEarly ? "no romaji" : "romaji after the first lessons",
      annotated.filter((t) => parseWords(t).some((w) => (isEarly ? !w.romaji && hasJapanese(w) : Boolean(w.romaji)))),
    ),
    ...items.flatMap((item) =>
      itemBlanks(item).flatMap((blank) => [
        ...(plainText(blankKeyLabel(blank)) === blankKeyText(blank) ? [] : [`${item.id} shows another key than it grades`]),
        ...(blank.mode === "contains" ? [blank.model ?? ""] : blank.keys)
          .filter((key) => key && !isBlankCorrect(blank, key))
          .map((key) => `${item.id} rejects its own key: ${key}`),
      ]),
    ),
  ];
}
