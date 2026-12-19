// Sample exam 1 (Minna lessons 26-30). Every question is newly written;
// the textbooks were used only to pick grammar points. Real exams will
// replace these sample sets.
import { choice, fill } from "@/data/lessons/builders";
import type { Exam } from "@/domain/exams";

export const EXAM_1: Exam = {
  id: "de-1",
  number: 1,
  title: "Đề 1",
  questions: [
    choice(
      "de-1-q1",
      "A：どうして パーティーに 来なかったんですか。\nB：ちょっと 用事が ＿＿んです。",
      ["ある", "あった", "あって", "あります"],
      1,
    ),
    choice(
      "de-1-q2",
      "わたしは 漢字が 少し ＿＿。",
      ["書きます", "書かせます", "書けます", "書かれます"],
      2,
    ),
    choice(
      "de-1-q3",
      "音楽を ＿＿ながら 勉強します。",
      ["聞いて", "聞く", "聞き", "聞いた"],
      2,
    ),
    choice(
      "de-1-q4",
      "この 店は 安い＿＿、おいしいし、よく 来ます。",
      ["し", "から", "が", "ても"],
      0,
    ),
    choice(
      "de-1-q5",
      "風で 窓が ＿＿ います。",
      ["開けて", "開いて", "開く", "開け"],
      1,
    ),
    choice(
      "de-1-q6",
      "電車に かさを 忘れて ＿＿。",
      ["おきました", "みました", "ありました", "しまいました"],
      3,
    ),
    choice(
      "de-1-q7",
      "壁に カレンダーが はって ＿＿。",
      ["います", "あります", "おきます", "しまいます"],
      1,
    ),
    fill(
      "de-1-q8",
      "旅行の 前に ホテルを 予約して ＿＿。（おく）",
      "おきます",
    ),
    fill(
      "de-1-q9",
      "「見る」の 可能形を ます形で 書いて ください。",
      "見られます", "みられます",
    ),
    fill(
      "de-1-q10",
      "ドアを 閉めます。→ ドアが ＿＿。",
      "閉まります", "しまります",
    ),
  ],
};
