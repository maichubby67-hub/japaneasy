import type { Workbook } from "@/domain/workbook";

/** Small lessons written for the tests; the real ones are private and live in Supabase. */
export const SAMPLE_WORKBOOKS: readonly Workbook[] = [
  {
    id: "bai-2",
    lesson: 2,
    title: "Bài 2",
    parts: [
      {
        id: "renshuu",
        title: "Renshuu B",
        groups: [
          {
            id: "2-RB1",
            title: "Bài 1",
            images: [{ src: "/workbooks/bai-2/sample.png", width: 40, height: 20 }],
            items: [
              {
                id: "2-RB1-1",
                kind: "blanks",
                prompt: "《これ|kore》《は|wa》（　　）《です。|desu.》",
                inline: true,
                blanks: [{ mode: "exact", keys: ["はさみ"], keyText: "《はさみ|hasami》" }],
                note: "《はさみ|hasami》: cái kéo",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "bai-26",
    lesson: 26,
    title: "Bài 26",
    parts: [
      {
        id: "rb",
        title: "Renshuu B",
        groups: [
          {
            id: "26-RB1",
            title: "Bài 1",
            columns: ["ます", "んです"],
            items: [
              {
                id: "26-RB1-1",
                kind: "table",
                cells: [
                  { given: "{走|はし}ります" },
                  { blank: { mode: "exact", keys: ["走るんです", "はしるんです"], keyText: "{走|はし}るんです" } },
                ],
              },
            ],
          },
          {
            id: "26-RB2",
            title: "Bài 2",
            items: [
              {
                id: "26-RB2-1",
                kind: "blanks",
                prompt: "Sao bạn cười thế?",
                inline: false,
                blanks: [
                  { mode: "contains", keys: [], required: ["んです"], model: "どうしてわらっているんですか。" },
                ],
              },
            ],
          },
        ],
      },
      {
        id: "fk",
        title: "Fukushuu",
        groups: [
          {
            id: "26-FK1",
            title: "Bài 1",
            items: [
              { id: "26-FK1-1", kind: "choice", prompt: "{雨|あめ}（　）ふっています。", choices: ["が", "を"], correctIndex: 0, note: "が" },
            ],
          },
        ],
      },
      {
        id: "kj",
        title: "Kanji",
        groups: [
          {
            id: "26-KJ1",
            title: "Bài 1",
            items: [{ id: "26-KJ1-1", kind: "choice", prompt: "やま", choices: ["山", "出"], correctIndex: 0 }],
          },
        ],
      },
    ],
  },
];
