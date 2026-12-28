import type { Flashcards, KanjiCard, VocabCard } from "@/domain/flashcards";

const word = (kana: string, ja: string, vi: string, quiz = true): VocabCard => ({
  id: ja.replace(/\{([^|]+)\|[^}]+\}/gu, "$1") || kana,
  kana,
  ja,
  front: ja || kana,
  vi,
  example: `${ja || kana}。`,
  exampleVi: vi,
  quiz,
});
const picture = (name: string) => ({ src: `/workbooks/kanji-1/${name}.webp`, width: 40, height: 20 });
const sun: KanjiCard = {
  id: "日",
  hanViet: "NHẬT",
  vi: "mặt trời",
  images: { character: picture("65e5c"), picture: picture("65e5p"), text: picture("65e5t") },
  readings: [{ name: "Âm Kun", reading: "ひ", words: [{ ja: "{日|ひ}", vi: "ngày" }] }],
};

/** Made-up cards for the tests; the real ones are private and live in Supabase. */
export const SAMPLE_FLASHCARDS: Flashcards = {
  vocab: [
    word("たべます", "{食|た}べます", "ăn"),
    word("のみます", "{飲|の}みます", "uống"),
    word("いきます", "{行|い}きます", "đi"),
    word("みます", "{見|み}ます", "xem"),
    word("ほん", "{本|ほん}", "sách"),
    word("コーヒー", "", "cà phê"),
    word("つくります、とります", "{作|つく}ります、{撮|と}ります", "làm, chụp"),
    word("[お]ちゃ", "[お]{茶|ちゃ}", "trà"),
    word("～さん", "", "anh, chị", false),
  ],
  kanji: [sun],
};
