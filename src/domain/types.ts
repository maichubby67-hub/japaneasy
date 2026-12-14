export type IsoDate = string; // "YYYY-MM-DD", local calendar date

export interface ClassSession {
  lesson: number;
  session: 1 | 2;
  date: IsoDate;
}

export interface Homework {
  id: string;
  lesson: number;
  title: string;
  dueDate: IsoDate;
  questionIds: string[];
}

export type Question =
  | {
      id: string;
      kind: "choice";
      prompt: string;
      hint?: string;
      choices: string[];
      correctIndex: number;
    }
  | {
      id: string;
      kind: "fill";
      prompt: string;
      hint?: string;
      acceptedAnswers: string[];
    };

export type Answer = number | string | null;

export interface Attempt {
  homeworkId: string;
  score: number;
  maxScore: number;
}

export interface VocabItem {
  word: string;
  kana: string;
  kanji: string;
  hanViet: string;
  meaningVi: string;
  example: string;
  exampleVi: string;
}
