"use client";

import { strFromU8, unzipSync } from "fflate";
import type { z } from "zod";
import { WORKBOOK_IMAGE_BUCKET, WORKBOOK_UPLOAD_BATCH, WORKBOOK_VOCAB_PART } from "@/constants/app";
import { flashcardProblems, FlashcardsSchema, kanjiPictures, type Flashcards } from "@/domain/flashcards";
import { workbookOutline, WorkbookPartSchema, WorkbookSchema, type Workbook } from "@/domain/workbook";
import { workbookProblems } from "@/domain/workbook-checks";
import type { Json } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/client";
import { loadWorkbooks, workbookImagePath } from "@/lib/workbooks";

const IMAGE_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
/** Pictures sent at the same time. */
const PARALLEL_UPLOADS = 12;

/** Cards of one lesson with the exercises made from its words (part WORKBOOK_VOCAB_PART). */
const LessonCardsSchema = FlashcardsSchema.extend({
  part: WorkbookPartSchema.refine((p) => p.id === WORKBOOK_VOCAB_PART, `id is not ${WORKBOOK_VOCAB_PART}`).optional(),
});
type LessonCards = z.infer<typeof LessonCardsSchema>;

export interface WorkbookPackage {
  workbooks: Workbook[];
  /** Flashcards by the id of their lesson, e.g. "bai-2". */
  flashcards: Map<string, LessonCards>;
  /** Pictures by their path in the bucket, e.g. "bai-2/b94a.png". */
  images: Map<string, Uint8Array<ArrayBuffer>>;
  /** What is wrong with the files; nothing is stored unless this is empty. */
  problems: string[];
}

const imagePathsOf = (wb: Workbook) =>
  wb.parts.flatMap((p) => p.groups.flatMap((g) => (g.images ?? []).map((i) => workbookImagePath(i.src))));
const cardPathsOf = (cards: Flashcards) =>
  cards.kanji.flatMap((c) => kanjiPictures(c).map((i) => workbookImagePath(i.src)));

/** The exercises of a card file must pass the same checks as those of a lesson. */
function cardProblems(id: string, { part, ...cards }: LessonCards): string[] {
  const lesson = Number(id.replace("bai-", ""));
  return [...flashcardProblems(cards), ...(part ? workbookProblems({ id, lesson, title: id, parts: [part] }) : [])];
}

/**
 * Read a lesson package: a .zip with "bai-<n>.json" lessons, "flashcards/bai-<n>.json"
 * cards for them, or both, and their pictures under "images/bai-<n>/" and
 * "images/kanji-<n>/". Null when it holds none of these.
 */
export function readWorkbookPackage(zip: Uint8Array): WorkbookPackage | null {
  let files: ReturnType<typeof unzipSync>;
  try {
    files = unzipSync(zip);
  } catch {
    return null;
  }
  const names = Object.keys(files);
  const images = new Map(
    names
      .filter((n) => /^images\/(?:bai|kanji)-\d+\/[\w.-]+$/u.test(n))
      .map((n) => [n.replace("images/", ""), new Uint8Array(files[n])]),
  );
  const problems: string[] = [];

  /** One parsed file, or null with its problems noted. */
  function read<T>(name: string, schema: z.ZodType<T>, check: (value: T) => string[], pictures: (value: T) => string[]) {
    let raw: unknown;
    try {
      raw = JSON.parse(strFromU8(files[name]));
    } catch {
      problems.push(`${name}: JSON`);
      return null;
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      problems.push(...parsed.error.issues.map((i) => `${name}: ${i.path.join(".")} ${i.message}`));
      return null;
    }
    const missing = pictures(parsed.data).filter((path) => !images.has(path));
    problems.push(...[...check(parsed.data), ...missing].map((p) => `${name}: ${p}`));
    return parsed.data;
  }

  const workbooks = names
    .filter((n) => /^bai-\d+\.json$/u.test(n))
    .flatMap((name) => read(name, WorkbookSchema, workbookProblems, imagePathsOf) ?? [])
    .sort((a, b) => a.lesson - b.lesson);
  const flashcards = new Map(
    names.flatMap((name) => {
      const id = /^flashcards\/(bai-\d+)\.json$/u.exec(name)?.[1];
      const cards = id && read(name, LessonCardsSchema, (value) => cardProblems(id, value), cardPathsOf);
      return id && cards ? [[id, cards] as const] : [];
    }),
  );
  return workbooks.length + flashcards.size + problems.length === 0 ? null : { workbooks, flashcards, images, problems };
}

/** Lessons of a package, with or without their exercises. */
export const packageLessonIds = ({ workbooks, flashcards }: WorkbookPackage): string[] => [
  ...new Set([...workbooks.map((wb) => wb.id), ...flashcards.keys()]),
];

const isVocabPart = (part: { id: string }) => part.id === WORKBOOK_VOCAB_PART;

/**
 * What each lesson becomes: exercises and flashcards are replaced apart, so
 * uploading one never drops the other. Cards for a lesson that is not in the
 * bank are left out.
 */
export function mergeLessons({ workbooks, flashcards }: WorkbookPackage, stored: readonly Workbook[]): Workbook[] {
  const old = new Map(stored.map((wb) => [wb.id, wb]));
  const sent = new Map(workbooks.map((wb) => [wb.id, wb]));
  return [...new Set([...sent.keys(), ...flashcards.keys()])].flatMap((id) => {
    const lesson = sent.get(id) ?? old.get(id);
    if (!lesson) return [];
    const file = flashcards.get(id);
    const vocabPart = file?.part ?? [lesson, old.get(id)].flatMap((wb) => wb?.parts ?? []).find(isVocabPart);
    const cards = (file && { vocab: file.vocab, kanji: file.kanji }) ?? lesson.flashcards ?? old.get(id)?.flashcards;
    return [
      {
        ...lesson,
        parts: [...(vocabPart ? [vocabPart] : []), ...lesson.parts.filter((p) => !isVocabPart(p))],
        ...(cards && { flashcards: cards }),
      },
    ];
  });
}

/** Store the lessons and their pictures. Returns the lessons whose cards have no lesson to go to. */
export async function storeWorkbookPackage(found: WorkbookPackage): Promise<string[]> {
  const supabase = getSupabase();
  const ids = packageLessonIds(found);
  const lessons = mergeLessons(found, await loadWorkbooks(ids));
  const orphans = ids.filter((id) => !lessons.some((wb) => wb.id === id));
  if (orphans.length > 0) return orphans;

  // Pictures first, so no lesson is ever shown without them.
  const { workbooks, flashcards, images } = found;
  const paths = [...new Set([...workbooks.flatMap(imagePathsOf), ...[...flashcards.values()].flatMap(cardPathsOf)])];
  for (let i = 0; i < paths.length; i += PARALLEL_UPLOADS) {
    await Promise.all(
      paths.slice(i, i + PARALLEL_UPLOADS).map(async (path) => {
        const contentType = IMAGE_TYPES[path.split(".").at(-1) ?? ""];
        const { error } = await supabase.storage
          .from(WORKBOOK_IMAGE_BUCKET)
          .upload(path, new Blob([images.get(path) ?? new Uint8Array()], { type: contentType }), {
            contentType,
            upsert: true,
          });
        if (error) throw error;
      }),
    );
  }
  for (let i = 0; i < lessons.length; i += WORKBOOK_UPLOAD_BATCH) {
    await supabase
      .from("workbooks")
      .upsert(
        lessons.slice(i, i + WORKBOOK_UPLOAD_BATCH).map((wb) => ({
          id: wb.id,
          lesson: wb.lesson,
          outline: workbookOutline(wb) as Json,
          content: wb as unknown as Json,
          updated_at: new Date().toISOString(),
        })),
      )
      .throwOnError();
  }
  return [];
}
