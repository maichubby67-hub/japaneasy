// Sample exam 5 (Minna lessons 46-50). Every question is newly written;
// the textbooks were used only to pick grammar points. Real exams will
// replace these sample sets.
import { choice, fill } from "@/data/lessons/builders";
import type { Exam } from "@/domain/exams";

export const EXAM_5: Exam = {
  id: "de-5",
  number: 5,
  title: "Đề 5",
  questions: [
    choice(
      "de-5-q1",
      "A：もう 晩ご飯を 食べましたか。\nB：いいえ、これから 食べる ＿＿です。",
      ["ばかり", "ところ", "ので", "から"],
      1,
    ),
    choice(
      "de-5-q2",
      "日本へ 来た ＿＿ですから、まだ 日本語が よく わかりません。",
      ["ため", "まま", "ばかり", "ように"],
      2,
    ),
    choice(
      "de-5-q3",
      "天気予報に よると、明日は 雪が 降る ＿＿。",
      ["そうです", "ところです", "ばかりです", "ためです"],
      0,
    ),
    choice(
      "de-5-q4",
      "隣の 部屋から 声が します。だれか いる ＿＿。",
      ["ばかりです", "ところです", "ようです", "つもりです"],
      2,
    ),
    choice(
      "de-5-q5",
      "母は 子どもに 野菜を ＿＿。（食べる）",
      ["食べられました", "食べさせました", "食べました", "食べたがりました"],
      1,
    ),
    choice(
      "de-5-q6",
      "すみませんが、気分が 悪いので、早く 帰らせて ＿＿。",
      ["あげませんか", "おきませんか", "いただけませんか", "しまいませんか"],
      2,
    ),
    choice(
      "de-5-q7",
      "社長は もう お帰りに ＿＿。",
      ["しました", "なりました", "いたしました", "まいりました"],
      1,
    ),
    fill(
      "de-5-q8",
      "わたしが 駅まで ご案内 ＿＿ます。",
      "いたし", "し",
    ),
    fill(
      "de-5-q9",
      "先生、何を ＿＿ますか。（食べる・尊敬語）",
      "召し上がり", "めしあがり",
    ),
    fill(
      "de-5-q10",
      "はじめまして。田中と ＿＿ます。（言う・謙譲語）",
      "申し", "もうし",
    ),
  ],
};
