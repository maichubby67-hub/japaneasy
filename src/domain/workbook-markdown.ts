// Homework typed as Markdown. The format is documented for the teacher (and
// for the Claude chat that prepares the file) in public/mau-bai-tap.md:
//
//   # Bài 28
//   ## Renshuu B
//   ### Bài 1: ～ながら
//   > Nối hai câu bằng ～ながら.
//   Ví dụ: 音楽[おんがく]を 聞[き]きながら 勉強[べんきょう]します。
//   1. テレビを ＿＿、ご飯[はん]を 食[た]べます。
//   Đáp án: 見[み]ながら / みながら
//
// It is read into the format of ./workbook-source.ts.
import { acceptedKeys, bracketToRuby, inKana, withoutReadings } from "./workbook-bracket";
import type { SourceBlank, SourceExercise, SourceItem, WorkbookSource } from "./workbook-source";

const HEADING = /^(#{1,3})\s+(.+)$/u;
const QUESTION = /^([0-9０-９]{1,3})\s*[.．)）]\s*(.+)$/u;
const CHOICE = /^(?:[-*]\s+)?([A-HＡ-Ｈ])\s*[.．)）]\s*(.+)$/u;
const ANSWER = /^Đáp\s*án(?:\s*[0-9]+)?\s*(\((?:đúng y|chính xác)\))?\s*[:：]\s*(.+)$/iu;
const FREE_ANSWER = /^tự\s*do(?:\s*\((?:mẫu\s*[:：])?\s*(.+)\))?$/iu;
const NOTE = /^Giải\s*thích\s*[:：]\s*(.+)$/iu;
const EXAMPLE = /^(?:Ví\s*dụ|例)\s*[0-9０-９]*\s*[:：]\s*(.+)$/iu;
const WORD_BOX = /^Từ(?:\s*cho\s*sẵn)?\s*[:：]\s*(.+)$/iu;
const IMAGE = /^!\[[^\]]*\]\(\s*([^)\s]+)\s*\)$/u;
const TABLE_ROW = /^\|(.+)\|$/u;
const TABLE_RULE = /^[\s|:-]+$/u;
/** A table cell the student fills in: "{書[か]ける / かける}". */
const TABLE_BOX = /^\{(.+)\}$/u;
const MARKER = /＿+|（[\s　]*）/gu;
/** Boxes typed with a normal keyboard. */
const ASCII_BOX = /_{2,}|\([\s　]*\)/gu;
const ALTERNATIVES = /\s*[/／]\s*/u;
const WORDS = /\s*[/／|｜]\s*/u;
const USED_WORD = /^~~(.+)~~$/u;
const LETTER_A = "A".charCodeAt(0);

/** Ids the site already uses for the usual parts; session 1 or 2 depends on them. */
const PART_IDS: [RegExp, string][] = [
  [/^renshuu|^練習/iu, "rb"],
  [/^mondai|^問題/iu, "md"],
  [/^fukushuu|^復習/iu, "fk"],
  [/^bài tập bổ trợ|^bổ trợ/iu, "sp"],
  [/^kanji|^漢字|^hán tự/iu, "kj"],
];

function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/đ/gu, "d")
    .normalize("NFD")
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
}

function partId(title: string, taken: ReadonlySet<string>): string {
  const known = PART_IDS.find(([name]) => name.test(title))?.[1];
  const wanted = [known, slug(title)].find((id) => id && !taken.has(id));
  return wanted ?? `p${taken.size + 1}`;
}

const letterIndex = (letter: string) => letter.normalize("NFKC").toUpperCase().charCodeAt(0) - LETTER_A;

interface Question {
  prompt: string;
  choices: string[];
  answers: { text: string; exact: boolean }[];
  note?: string;
}

function blank({ text, exact }: Question["answers"][number]): SourceBlank {
  const free = FREE_ANSWER.exec(text);
  if (free) return { k: "req", req: [], model: withoutReadings(free[1] ?? "") || "（自由）" };
  const answers = text.split(ALTERNATIVES).filter(Boolean);
  // An exact box takes only what is written, e.g. the kanji and not its reading.
  return exact ? { k: "x", keys: answers.map(withoutReadings) } : { k: "sent", keys: acceptedKeys(answers) };
}

function toItem(q: Question): SourceItem {
  const prompt = q.prompt.replace(ASCII_BOX, (box) => (box.startsWith("_") ? "＿＿" : "（　）"));
  const note = q.note ? { n: q.note } : {};
  if (q.choices.length > 0) {
    const answer = q.answers[0]?.text ?? "";
    const spelled = [withoutReadings(answer), inKana(answer)];
    const byLetter = /^[A-HＡ-Ｈ]$/iu.test(answer) ? letterIndex(answer) : -1;
    return {
      c: true,
      h: bracketToRuby(prompt),
      o: q.choices.map(bracketToRuby),
      a: byLetter >= 0 ? byLetter : q.choices.findIndex((c) => spelled.includes(withoutReadings(c))),
      ...note,
    };
  }
  return {
    h: bracketToRuby(prompt),
    inline: (prompt.match(MARKER)?.length ?? 0) > 0,
    b: q.answers.map(blank),
    ...note,
  };
}

function tableRow(row: string): SourceItem {
  return {
    conj: true,
    cells: tableCells(row).map((cell) => {
      const box = TABLE_BOX.exec(cell);
      return box ? { b: blank({ text: box[1], exact: false }) } : { g: bracketToRuby(cell) };
    }),
  };
}

const tableCells = (row: string) => row.split("|").map((c) => c.trim());

/** Lines that belong to nothing are returned, so the teacher can see what was not read. */
export function parseWorkbookMarkdown(
  text: string,
  lesson: number,
): { source: WorkbookSource; ignored: string[] } {
  const parts: Record<string, string> = {};
  const exercises: SourceExercise[] = [];
  const ignored: string[] = [];
  let part = "";
  let exercise: SourceExercise | null = null;
  let question: Question | null = null;

  const closeQuestion = () => {
    if (exercise && question) exercise.items.push(toItem(question));
    question = null;
  };
  const closeExercise = () => {
    closeQuestion();
    if (exercise?.items.length) exercises.push(exercise);
    exercise = null;
  };

  for (const raw of text.split(/\r?\n/u)) {
    // Claude often bolds labels ("**Đáp án:** …"); the marks mean nothing here.
    const line = raw.replace(/\*\*/gu, "").trim();
    if (!line || /^-{3,}$/u.test(line)) continue;
    let m: RegExpExecArray | null;

    if ((m = HEADING.exec(line))) {
      closeExercise();
      if (m[1].length === 2) {
        part = partId(m[2], new Set(Object.keys(parts)));
        parts[part] = m[2];
      } else if (m[1].length === 3 && part) {
        const number = exercises.filter((e) => e.part === part).length + 1;
        exercise = { id: `${lesson}-${part}-${number}`, part, t: m[2], items: [] };
      }
      continue;
    }
    if (!exercise) {
      ignored.push(line);
      continue;
    }
    // Copies, because the closures above also assign these two.
    const e: SourceExercise = exercise;
    const q: Question | null = question as Question | null;

    if ((m = ANSWER.exec(line)) && q) q.answers.push({ text: m[2].trim(), exact: Boolean(m[1]) });
    else if ((m = NOTE.exec(line)) && q) q.note = m[1];
    else if ((m = CHOICE.exec(line)) && q && letterIndex(m[1]) === q.choices.length) q.choices.push(m[2]);
    else if ((m = QUESTION.exec(line))) {
      closeQuestion();
      question = { prompt: m[2], choices: [], answers: [] };
    } else if ((m = IMAGE.exec(line))) e.img = [...(e.img ?? []), m[1]];
    else if ((m = EXAMPLE.exec(line))) e.ex = [...(e.ex ?? []), bracketToRuby(m[1])];
    else if ((m = WORD_BOX.exec(line))) {
      const words = m[1].split(WORDS).filter(Boolean);
      e.w = words.map((word) => {
        const used = USED_WORD.exec(word);
        return { h: bracketToRuby(used ? used[1] : word), s: Boolean(used) };
      });
    } else if ((m = TABLE_ROW.exec(line))) {
      closeQuestion();
      if (TABLE_RULE.test(line)) continue;
      if (e.cols) e.items.push(tableRow(m[1]));
      else e.cols = tableCells(m[1]);
    } else if (line.startsWith(">")) e.i = [e.i, line.slice(1).trim()].filter(Boolean).join(" ");
    else if (q && q.answers.length === 0 && q.choices.length === 0) q.prompt += line;
    else ignored.push(line);
  }
  closeExercise();
  return { source: { lesson, parts, exercises }, ignored };
}
