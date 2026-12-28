import { toHiragana, toKana, toRomaji } from "wanakana";
import { z } from "zod";
import { FLASHCARD_CHOICES, PERCENT } from "@/constants/app";
import { parseFurigana, plainText } from "./furigana";

/**
 * Flashcards of one lesson: every word of the Minna vocabulary list, and the
 * kanji the lesson is paired with. Japanese text uses the notation in ./furigana.ts.
 */

const Text = z.string().min(1);

/** Groups of the word list; phrases are the conversation ("kaiwa") expressions. */
export const WORD_TYPES = ["noun", "verb", "adjective", "adverb", "phrase"] as const;
export const WordTypeSchema = z.enum(WORD_TYPES);
export type WordType = z.infer<typeof WordTypeSchema>;

export const VocabCardSchema = z.object({
  /** The word as written, so progress survives edits to the card. */
  id: Text,
  /** Missing on cards uploaded before the words were sorted. */
  type: WordTypeSchema.optional(),
  kana: Text,
  /** The word with its kanji, or empty when it is written in kana. */
  ja: z.string(),
  /** What the front shows; holds romaji in the first lessons. */
  front: Text,
  vi: Text,
  example: Text,
  exampleVi: Text,
  /** Prefixes and interjections are cards only, never questions. */
  quiz: z.boolean(),
});
export type VocabCard = z.infer<typeof VocabCardSchema>;

const PictureSchema = z.object({
  src: z.string().startsWith("/"),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
export type Picture = z.infer<typeof PictureSchema>;

export const KanjiCardSchema = z.object({
  /** The character itself. */
  id: Text,
  hanViet: Text,
  vi: Text,
  /** Cut from the book: the character, its picture and the explanation. */
  images: z.object({ character: PictureSchema, picture: PictureSchema, text: PictureSchema }),
  /** Words by on / kun reading. */
  readings: z
    .array(
      z.object({
        name: Text,
        reading: z.string(),
        words: z.array(z.object({ ja: Text, vi: Text })).min(1),
      }),
    )
    .min(1),
});
export type KanjiCard = z.infer<typeof KanjiCardSchema>;

export const FlashcardsSchema = z.object({
  vocab: z.array(VocabCardSchema).min(1),
  kanji: z.array(KanjiCardSchema),
});
export type Flashcards = z.infer<typeof FlashcardsSchema>;

export const DECKS = ["vocab", "kanji"] as const;
export const DeckSchema = z.enum(DECKS);
export type Deck = z.infer<typeof DeckSchema>;

const KANJI = /[\u4e00-\u9fff々]/u;

export const kanjiPictures = (card: KanjiCard): Picture[] => [
  card.images.character,
  card.images.picture,
  card.images.text,
];

/** What the schema cannot see: repeated cards and kanji without a reading. Empty list = ready. */
export function flashcardProblems({ vocab, kanji }: Flashcards): string[] {
  const repeated = (cards: readonly { id: string }[]) =>
    cards.filter((c, i) => cards.findIndex((o) => o.id === c.id) !== i).map((c) => `repeated: ${c.id}`);
  const texts = [
    ...vocab.flatMap((c) => [c.front, c.ja, c.example]),
    ...kanji.flatMap((c) => c.readings.flatMap((r) => r.words.map((w) => w.ja))),
  ];
  return [
    ...repeated(vocab),
    ...repeated(kanji),
    ...texts
      .filter((t) => parseFurigana(t).some((s) => !s.reading && KANJI.test(s.text)))
      .map((t) => `no furigana: ${t}`),
  ];
}

/* ---------- Learning a deck ---------- */

const CardStatSchema = z.object({
  /** Times the card was turned to its meaning. */
  flips: z.number().int().nonnegative(),
  /** Times it was swiped left. */
  again: z.number().int().nonnegative(),
  known: z.boolean(),
});
export type CardStat = z.infer<typeof CardStatSchema>;

export const CardStatsSchema = z.record(z.string(), CardStatSchema);
export type CardStats = z.infer<typeof CardStatsSchema>;

export const NEW_CARD: CardStat = { flips: 0, again: 0, known: false };

export interface DeckState {
  /** Cards still to learn; the first is on screen. */
  queue: string[];
  stats: CardStats;
  /** The last swipe, which can be taken back once. */
  last: { id: string; known: boolean } | null;
}

export const statOf = (stats: CardStats, id: string): CardStat => stats[id] ?? NEW_CARD;

/** Continue a deck: cards swiped left most often come last, as they did when they were swiped. */
export function openDeck(ids: readonly string[], stats: CardStats): DeckState {
  return {
    queue: ids
      .filter((id) => !statOf(stats, id).known)
      .sort((a, b) => statOf(stats, a).again - statOf(stats, b).again),
    stats,
    last: null,
  };
}

const withStat = (state: DeckState, id: string, change: Partial<CardStat>): CardStats => ({
  ...state.stats,
  [id]: { ...statOf(state.stats, id), ...change },
});

/** Count one look at the meaning of the card on screen. */
export function countFlip(state: DeckState): DeckState {
  const [id] = state.queue;
  if (id === undefined) return state;
  return { ...state, stats: withStat(state, id, { flips: statOf(state.stats, id).flips + 1 }) };
}

/** Swipe right: known, the card leaves the deck. Swipe left: it goes to the back. */
export function swipe(state: DeckState, known: boolean): DeckState {
  const [id, ...rest] = state.queue;
  if (id === undefined) return state;
  const again = statOf(state.stats, id).again + (known ? 0 : 1);
  return {
    queue: known ? rest : [...rest, id],
    stats: withStat(state, id, { known, again }),
    last: { id, known },
  };
}

export function undoSwipe(state: DeckState): DeckState {
  const { last } = state;
  if (!last) return state;
  const again = statOf(state.stats, last.id).again - (last.known ? 0 : 1);
  return {
    queue: [last.id, ...state.queue.filter((id) => id !== last.id)],
    stats: withStat(state, last.id, { known: false, again }),
    last: null,
  };
}

/** Learn these cards again; their counts stay, and so do the other cards. */
export function restartDeck(ids: readonly string[], state: DeckState): DeckState {
  const own = new Set(ids);
  const stats = Object.fromEntries(
    Object.entries(state.stats).map(([id, s]) => [id, own.has(id) ? { ...s, known: false } : s]),
  );
  return { queue: [...ids], stats, last: null };
}

export interface DeckTotals {
  known: number;
  total: number;
  flips: number;
}

/** Totals over the cards the deck has now; cards taken out of the lesson no longer count. */
export function deckTotals(ids: readonly string[], stats: CardStats): DeckTotals {
  const own = ids.map((id) => statOf(stats, id));
  return {
    known: own.filter((s) => s.known).length,
    total: ids.length,
    flips: own.reduce((sum, s) => sum + s.flips, 0),
  };
}

/** Hardest cards first: most often swiped left, then most often turned. */
export function hardestFirst<T extends { id: string }>(cards: readonly T[], stats: CardStats): T[] {
  return [...cards].sort((a, b) => {
    const [x, y] = [statOf(stats, a.id), statOf(stats, b.id)];
    return y.again - x.again || y.flips - x.flips;
  });
}

/* ---------- The exercise after 100% ---------- */

const IGNORED = /[\s。、．.,!?！？〜～[\]・]/gu;

/** Width, romaji, katakana and long vowels written one way, so only the word itself is compared. */
function normalizeWord(raw: string): string {
  const text = raw.normalize("NFKC").toLowerCase().replace(IGNORED, "");
  return toHiragana(/[a-z]/u.test(text) ? toKana(text) : text, { convertLongVowelMark: false })
    .replace(/(.)ー/gu, (_, kana: string) => kana + toHiragana(toRomaji(kana).slice(-1)))
    .replace(/t(?=ち)/gu, "っ")
    .replace(/てぃ/gu, "ち")
    .replace(/でぃ/gu, "じ");
}

/** "A、B" are two ways to write a word, either or both will do; what stands in [ ] may be left out. */
const spellings = (word: string): string[] =>
  [word, ...word.split("、")].flatMap((w) => [w.replace(/\[[^\]]*\]/gu, ""), w.replace(/[[\]]/gu, "")]);

/** The student typed this word, in kana, kanji or romaji. */
export function isWordRight(card: VocabCard, given: string): boolean {
  const typed = normalizeWord(given);
  return typed !== "" && [card.kana, plainText(card.ja)].flatMap(spellings).some((s) => normalizeWord(s) === typed);
}

const QuizAnswerSchema = z.object({ given: z.string(), right: z.boolean() });
const QuizQuestionSchema = z.object({
  id: z.string(),
  /** Card ids to choose from; null = type the word. */
  choices: z.array(z.string()).nullable(),
});
export const QuizSchema = z.object({
  questions: z.array(QuizQuestionSchema).min(1),
  answers: z.array(QuizAnswerSchema),
  /** Only the words that were wrong: not a score for the whole lesson. */
  partial: z.boolean(),
});
export type Quiz = z.infer<typeof QuizSchema>;

export type Shuffle = <T>(list: readonly T[]) => T[];

export const shuffle: Shuffle = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const isVerb = (card: VocabCard) => card.kana.endsWith("ます");

/** Other kanji words, verbs beside verbs so the ending gives nothing away. */
function distractors(card: VocabCard, pool: readonly VocabCard[], mix: Shuffle): VocabCard[] {
  const others = mix(pool.filter((o) => o.ja && plainText(o.ja) !== plainText(card.ja)));
  const alike = (o: VocabCard) => isVerb(o) === isVerb(card);
  return [...others.filter(alike), ...others.filter((o) => !alike(o))].slice(0, FLASHCARD_CHOICES - 1);
}

/**
 * Every word once, asked in Vietnamese. Half are multiple choice between words
 * with kanji (fewer when the lesson has few), the rest are typed.
 */
export function buildQuiz(cards: readonly VocabCard[], only: readonly string[] | null = null, mix: Shuffle = shuffle): Quiz {
  const pool = cards.filter((c) => c.quiz);
  const asked = only ? pool.filter((c) => only.includes(c.id)) : pool;
  const chosen = new Set(
    mix(asked.filter((c) => c.ja))
      .slice(0, Math.floor(asked.length / 2))
      .map((c) => c.id),
  );
  return {
    questions: mix(asked).map((c) => ({
      id: c.id,
      choices: chosen.has(c.id) ? mix([c, ...distractors(c, pool, mix)]).map((o) => o.id) : null,
    })),
    answers: [],
    partial: only !== null,
  };
}

export function answerQuiz(quiz: Quiz, card: VocabCard, given: string): Quiz {
  const question = quiz.questions[quiz.answers.length];
  const right = question.choices ? given === card.id : isWordRight(card, given);
  return { ...quiz, answers: [...quiz.answers, { given, right }] };
}

export const wrongIds = (quiz: Quiz): string[] =>
  quiz.questions.filter((_, i) => quiz.answers[i]?.right === false).map((q) => q.id);

/** Right answers and the score on the 100-point scale. */
export function quizScore(quiz: Quiz): { right: number; total: number; percent: number } {
  const right = quiz.answers.filter((a) => a.right).length;
  const total = quiz.questions.length;
  return { right, total, percent: Math.round((right / total) * PERCENT) };
}
