// Sample exam 4 (Minna lessons 41-45). Every question is newly written;
// the textbooks were used only to pick grammar points. Real exams will
// replace these sample sets.
import { choice, fill } from "@/data/lessons/builders";
import type { Exam } from "@/domain/exams";

export const EXAM_4: Exam = {
  id: "de-4",
  number: 4,
  title: "Đề 4",
  questions: [
    choice(
      "de-4-q1",
      "わたしは 先生に 辞書を ＿＿。",
      ["くださいました", "いただきました", "やりました", "さしあげました"],
      1,
    ),
    choice(
      "de-4-q2",
      "社長が わたしに 本を ＿＿。",
      ["いただきました", "さしあげました", "もらいました", "くださいました"],
      3,
    ),
    choice(
      "de-4-q3",
      "日本語を 勉強する ＿＿、日本へ 来ました。",
      ["ために", "ように", "のに", "とおりに"],
      0,
    ),
    choice(
      "de-4-q4",
      "この はさみは 紙を 切る ＿＿ 使います。",
      ["ように", "のに", "ことに", "ほど"],
      1,
    ),
    choice(
      "de-4-q5",
      "今にも 雨が ＿＿そうです。",
      ["降る", "降って", "降り", "降った"],
      2,
    ),
    choice(
      "de-4-q6",
      "ちょっと 切手を 買って ＿＿。",
      ["来ます", "いきます", "います", "あります"],
      0,
    ),
    choice(
      "de-4-q7",
      "ゆうべ お酒を 飲み ＿＿。",
      ["やすいです", "すぎました", "にくいです", "そうです"],
      1,
    ),
    fill(
      "de-4-q8",
      "道に ＿＿ 場合は、電話して ください。（迷う）",
      "迷った", "まよった",
    ),
    fill(
      "de-4-q9",
      "この ペンは 軽くて、とても 書き＿＿です。",
      "やすい",
    ),
    fill(
      "de-4-q10",
      "薬を 飲んだ ＿＿、熱が 下がりません。",
      "のに",
    ),
  ],
};
