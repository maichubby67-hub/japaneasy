// Sample exam 2 (Minna lessons 31-35). Every question is newly written;
// the textbooks were used only to pick grammar points. Real exams will
// replace these sample sets.
import { choice, fill } from "@/data/lessons/builders";
import type { Exam } from "@/domain/exams";

export const EXAM_2: Exam = {
  id: "de-2",
  number: 2,
  title: "Đề 2",
  questions: [
    choice(
      "de-2-q1",
      "疲れたから、もう ＿＿。",
      ["寝ろう", "寝るよう", "寝よう", "寝よ"],
      2,
    ),
    choice(
      "de-2-q2",
      "来年 日本へ 留学する ＿＿です。",
      ["つもり", "よう", "ため", "はず"],
      0,
    ),
    choice(
      "de-2-q3",
      "熱が あるなら、薬を ＿＿ ほうが いいですよ。",
      ["飲んで", "飲み", "飲む", "飲んだ"],
      3,
    ),
    choice(
      "de-2-q4",
      "空が 暗いですね。雨が 降る ＿＿。",
      ["つもりです", "かもしれません", "ところです", "ほうが いいです"],
      1,
    ),
    choice(
      "de-2-q5",
      "この マークは「入るな」、つまり ＿＿ という 意味です。",
      ["入っても いい", "入りたい", "入っては いけない", "入って ください"],
      2,
    ),
    choice(
      "de-2-q6",
      "先生が 言った ＿＿、書いて ください。",
      ["とおりに", "あとで", "まえに", "ながら"],
      0,
    ),
    choice(
      "de-2-q7",
      "ご飯を 食べた ＿＿、歯を みがきます。",
      ["ずに", "あとで", "とおりに", "ながら"],
      1,
    ),
    fill(
      "de-2-q8",
      "雨が ＿＿ば、試合は ありません。（降る）",
      "降れ", "ふれ",
    ),
    fill(
      "de-2-q9",
      "値段が ＿＿ば、買います。（安い）",
      "安けれ", "やすけれ",
    ),
    fill(
      "de-2-q10",
      "「頑張る」の 命令形を 書いて ください。",
      "頑張れ", "がんばれ",
    ),
  ],
};
