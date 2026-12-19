// Sample exam 3 (Minna lessons 36-40). Every question is newly written;
// the textbooks were used only to pick grammar points. Real exams will
// replace these sample sets.
import { choice, fill } from "@/data/lessons/builders";
import type { Exam } from "@/domain/exams";

export const EXAM_3: Exam = {
  id: "de-3",
  number: 3,
  title: "Đề 3",
  questions: [
    choice(
      "de-3-q1",
      "毎日 練習して、泳げる ＿＿ なりました。",
      ["ために", "ことに", "ように", "ほどに"],
      2,
    ),
    choice(
      "de-3-q2",
      "かぜを 引かない ＿＿、毎朝 運動して います。",
      ["ように", "ために", "とおりに", "のに"],
      0,
    ),
    choice(
      "de-3-q3",
      "わたしは 先生に ＿＿。（ほめる）",
      ["ほめました", "ほめられました", "ほめさせました", "ほめて あげました"],
      1,
    ),
    choice(
      "de-3-q4",
      "この お寺は 600年前に ＿＿。",
      ["建ちました", "建てました", "建てさせました", "建てられました"],
      3,
    ),
    choice(
      "de-3-q5",
      "子どもが 公園で 遊んで いる ＿＿が 見えます。",
      ["の", "こと", "もの", "ため"],
      0,
    ),
    choice(
      "de-3-q6",
      "かぎを かける ＿＿を 忘れました。",
      ["ため", "もの", "の", "よう"],
      2,
    ),
    choice(
      "de-3-q7",
      "地震 ＿＿ 電車が 止まりました。",
      ["に", "を", "で", "が"],
      2,
    ),
    fill(
      "de-3-q8",
      "パーティーに 何人 来るか ＿＿ません。（わかる）",
      "わかり", "分かり",
    ),
    fill(
      "de-3-q9",
      "ニュースを 聞いて、＿＿ました。（びっくりする）",
      "びっくりし",
    ),
    fill(
      "de-3-q10",
      "この 服を 着て ＿＿も いいですか。（みる）",
      "み", "見",
    ),
  ],
};
