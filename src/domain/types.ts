import type { SKILLS } from "@/constants/app";

export type IsoDate = string; // "YYYY-MM-DD", local calendar date
export type IsoMonth = string; // "YYYY-MM"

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
      /** Reading text shown above the question (question-bank questions). */
      passage?: string;
      choices: string[];
      correctIndex: number;
    }
  | {
      id: string;
      kind: "fill";
      prompt: string;
      hint?: string;
      passage?: string;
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

/** Which part of the textbook an exercise set practises. */
export type Skill = (typeof SKILLS)[number];

/** One grammar point of a lesson, written in our own words (teacher-facing). */
export interface GrammarPoint {
  id: string;
  pattern: string;
  noteVi: string;
}

/** A group of questions that can be assigned as one homework. */
export interface ExerciseSet {
  id: string;
  session: 1 | 2;
  skill: Skill;
  title: string;
  /** Original reading text shown above the questions (reading sets only). */
  passage?: string;
  /** Grammar point ids this set targets. */
  grammarPointIds: string[];
  questions: Question[];
}

/**
 * All teaching content for one Minna lesson. Questions are written fresh for
 * the lesson's grammar and vocabulary; nothing is copied from the books.
 */
export interface LessonContent {
  lesson: number;
  grammarPoints: GrammarPoint[];
  vocab: VocabItem[];
  exerciseSets: ExerciseSet[];
}

/** A question as sent to a student before submitting: answers removed. */
export type PublicQuestion =
  | { id: string; kind: "choice"; prompt: string; hint?: string; passage?: string; choices: string[] }
  | { id: string; kind: "fill"; prompt: string; hint?: string; passage?: string };

/** Who receives a homework assignment. */
export type AssignmentTarget =
  | { kind: "class"; classId: string }
  | { kind: "student"; studentId: string };
