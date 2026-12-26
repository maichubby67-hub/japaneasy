// Reads the homework files the teacher uploads (md, json, or a zip of them
// with pictures) into workbooks. Everything runs in the browser.
import { unzipSync } from "fflate";
import { z } from "zod";
import { IMAGE_MIME_TYPES, WORKBOOK_IMAGE_BUCKET } from "@/constants/app";
import { LessonSchema } from "@/domain/schemas";
import { validateWorkbook, WorkbookSchema, type Workbook } from "@/domain/workbook";
import { BracketWorkbookSchema, fromBracketWorkbook } from "@/domain/workbook-bracket";
import { parseWorkbookMarkdown } from "@/domain/workbook-markdown";
import {
  buildWorkbook,
  WorkbookSourceSchema,
  type PlacedImage,
  type Tokenize,
  type WorkbookSource,
} from "@/domain/workbook-source";

/** Why a file cannot be used; the page words it for the teacher. */
export type FileProblem = "unreadable" | "unknownFormat" | "noLesson" | "empty" | "badField" | "badQuestion" | "missingImage";

export class WorkbookFileError extends Error {
  constructor(
    readonly problem: FileProblem,
    /** Where in the file, e.g. a question or a picture name. */
    readonly where: string,
  ) {
    super(`${problem}: ${where}`);
  }
}

export interface FileEntry {
  name: string;
  bytes: Uint8Array<ArrayBuffer>;
}

export interface Picture {
  /** Object name in the picture bucket. */
  path: string;
  mime: string;
  bytes: Uint8Array<ArrayBuffer>;
}

export interface ReadWorkbook {
  workbook: Workbook;
  pictures: Picture[];
  fileName: string;
  /** Exercises without an answer key, and lines that were not understood. */
  leftOut: string[];
}

export interface ReadTools {
  tokenize: Tokenize;
  measure: (picture: Blob) => Promise<{ width: number; height: number }>;
}

/** "Bài 28", "Bai28_BaiTap", "第２８課" or just "28". */
const LESSON_NUMBER = /(?:bài|bai|lesson|第)[\s_-]*(\d{1,2})|^\s*(\d{1,2})\s*$/iu;
const DOCUMENT = /\.(json|md|markdown)$/iu;
const ZIP = /\.zip$/iu;
const FENCED_JSON = /```json\s*\n([\s\S]+?)\n\s*```/u;
/** Hash characters kept in a picture's name: enough to tell a lesson's pictures apart. */
const HASH_BYTES = 8;
/** The same limit as the check on workbook_parts.part_id. */
const PART_ID_MAX_LENGTH = 40;

const baseName = (path: string) => path.split("/").at(-1) ?? path;
const extension = (path: string) => (path.split(".").at(-1) ?? "").toLowerCase();

function unpack(file: FileEntry): FileEntry[] {
  if (!ZIP.test(file.name)) return [file];
  try {
    return Object.entries(unzipSync(file.bytes))
      .filter(([name]) => !name.endsWith("/") && !name.startsWith("__MACOSX/") && !baseName(name).startsWith("."))
      .map(([name, bytes]) => ({ name, bytes: new Uint8Array(bytes) }));
  } catch {
    throw new WorkbookFileError("unreadable", file.name);
  }
}

/** The lesson number written in the file, else in its name. */
function lessonOf(candidates: readonly unknown[], fileName: string): number {
  for (const candidate of candidates) {
    const match = typeof candidate === "string" ? LESSON_NUMBER.exec(candidate.normalize("NFKC")) : null;
    const lesson = LessonSchema.safeParse(match ? Number(match[1] ?? match[2]) : candidate);
    if (lesson.success) return lesson.data;
  }
  throw new WorkbookFileError("noLesson", fileName);
}

function parseAs<T>(schema: z.ZodType<T>, data: unknown, fileName: string): T {
  const parsed = schema.safeParse(data);
  if (parsed.success) return parsed.data;
  throw new WorkbookFileError("badField", `${fileName}: ${parsed.error.issues[0].path.join(" › ")}`);
}

type Content = { source: WorkbookSource; leftOut: string[] } | { workbook: Workbook };

const JsonShape = z.object({
  lesson: z.unknown().optional(),
  title: z.unknown().optional(),
  exercises: z.array(z.unknown()).optional(),
  parts: z.unknown().optional(),
});

function readJson(text: string, fileName: string): Content {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/u, ""));
  } catch {
    throw new WorkbookFileError("unreadable", fileName);
  }
  const shape = JsonShape.safeParse(data);
  if (!shape.success) throw new WorkbookFileError("unknownFormat", fileName);
  const { exercises, parts, title } = shape.data;
  const firstPart: unknown = Array.isArray(parts) ? parts[0] : undefined;
  const partHas = (key: string) => typeof firstPart === "object" && firstPart !== null && key in firstPart;
  const lesson = () => lessonOf([shape.data.lesson, title, fileName], fileName);

  if (exercises) {
    return { source: parseAs(WorkbookSourceSchema, { ...shape.data, lesson: lesson() }, fileName), leftOut: [] };
  }
  if (partHas("exercises")) {
    const { source, skipped } = fromBracketWorkbook(lesson(), parseAs(BracketWorkbookSchema, data, fileName));
    return { source, leftOut: skipped };
  }
  if (partHas("groups")) {
    const number = lesson();
    const own = { id: `bai-${number}`, lesson: number, title: `Bài ${number}`, parts };
    return { workbook: parseAs(WorkbookSchema, own, fileName) };
  }
  throw new WorkbookFileError("unknownFormat", fileName);
}

function readDocument({ name, bytes }: FileEntry): Content {
  const text = new TextDecoder().decode(bytes);
  if (extension(name) === "json") return readJson(text, name);
  const fenced = FENCED_JSON.exec(text);
  if (fenced) return readJson(fenced[1], name);
  const title = /^#\s+(.+)$/mu.exec(text)?.[1];
  const { source, ignored } = parseWorkbookMarkdown(text, lessonOf([title, name], name));
  return { source, leftOut: ignored };
}

/** Name pictures by their content: a new picture never replaces one that given homework still shows. */
async function placePicture(lesson: number, entry: FileEntry, measure: ReadTools["measure"]) {
  const mime = IMAGE_MIME_TYPES[extension(entry.name)];
  if (!mime) throw new WorkbookFileError("missingImage", entry.name);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", entry.bytes));
  const hash = [...digest.slice(0, HASH_BYTES)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const path = `bai-${lesson}/${hash}.${extension(entry.name)}`;
  const size = await measure(new Blob([entry.bytes], { type: mime })).catch(() => {
    throw new WorkbookFileError("missingImage", entry.name);
  });
  const image: PlacedImage = { src: `/${WORKBOOK_IMAGE_BUCKET}/${path}`, ...size };
  return { image, picture: { path, mime, bytes: entry.bytes } satisfies Picture };
}

/** First question that cannot be shown or graded, e.g. without an answer; null when all are fine. */
function brokenQuestion(workbook: Workbook): string | null {
  for (const part of workbook.parts) {
    for (const group of part.groups) {
      const index = group.items.findIndex((item) => {
        const alone = { ...workbook, parts: [{ ...part, groups: [{ ...group, items: [item] }] }] };
        return !WorkbookSchema.safeParse(alone).success || validateWorkbook(alone).length > 0;
      });
      if (index >= 0) return `${part.title} › ${group.title} › ${index + 1}`;
    }
  }
  return validateWorkbook(workbook)[0] ?? null;
}

/** Part ids go into addresses and exercise references, so they keep to plain characters. */
function withPlainPartIds(workbook: Workbook): Workbook {
  return { ...workbook, parts: workbook.parts.map((p) => ({ ...p, id: p.id.replace(/[^\w-]+/gu, "-").slice(0, PART_ID_MAX_LENGTH) })) };
}

async function toWorkbook(document: FileEntry, all: readonly FileEntry[], tools: ReadTools): Promise<ReadWorkbook | null> {
  const content = readDocument(document);
  const fileName = baseName(document.name);
  if ("workbook" in content) {
    const broken = brokenQuestion(content.workbook);
    if (broken) throw new WorkbookFileError("badQuestion", broken);
    return { workbook: withPlainPartIds(content.workbook), pictures: [], fileName, leftOut: [] };
  }

  const { source, leftOut } = content;
  if (source.exercises.length === 0) return null;
  const stray = source.exercises.find((e) => !(e.part in source.parts));
  if (stray) throw new WorkbookFileError("badField", `${fileName}: ${stray.t} › part`);

  const wanted = new Set(source.exercises.flatMap((e) => e.img ?? []).filter((img) => typeof img === "string"));
  const placed = new Map<string, Awaited<ReturnType<typeof placePicture>>>();
  for (const name of wanted) {
    const same = (path: string) => baseName(path).toLowerCase() === baseName(name).toLowerCase();
    const entry = all.find((f) => f.name === name) ?? all.find((f) => same(f.name));
    if (!entry) throw new WorkbookFileError("missingImage", name);
    placed.set(name, await placePicture(source.lesson, entry, tools.measure));
  }
  const workbook = buildWorkbook(source, tools.tokenize, (image) => {
    if (typeof image !== "string") return image;
    const found = placed.get(image);
    if (!found) throw new WorkbookFileError("missingImage", image);
    return found.image;
  });
  const broken = brokenQuestion(workbook);
  if (broken) throw new WorkbookFileError("badQuestion", broken);
  return { workbook: withPlainPartIds(workbook), pictures: [...placed.values()].map((p) => p.picture), fileName, leftOut };
}

/** Every lesson found in the uploaded files, in file order. */
export async function readWorkbookFiles(files: readonly FileEntry[], tools: ReadTools): Promise<ReadWorkbook[]> {
  const entries = files.flatMap(unpack);
  const documents = entries.filter((f) => DOCUMENT.test(f.name));
  const name = files.map((f) => f.name).join(", ");
  if (documents.length === 0) throw new WorkbookFileError("empty", name);
  const read: ReadWorkbook[] = [];
  for (const document of documents) {
    const result = await toWorkbook(document, entries, tools);
    if (result) read.push(result);
  }
  if (read.length === 0) throw new WorkbookFileError("empty", name);
  return read;
}
