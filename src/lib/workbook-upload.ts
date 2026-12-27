"use client";

import { strFromU8, unzipSync } from "fflate";
import { WORKBOOK_IMAGE_BUCKET } from "@/constants/app";
import { workbookOutline, WorkbookSchema, type Workbook } from "@/domain/workbook";
import { workbookProblems } from "@/domain/workbook-checks";
import type { Json } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/client";
import { workbookImagePath } from "@/lib/workbooks";

const IMAGE_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
/** Pictures sent at the same time. */
const PARALLEL_UPLOADS = 6;

export interface WorkbookPackage {
  workbooks: Workbook[];
  /** Pictures by their path in the bucket, e.g. "bai-2/b94a.png". */
  images: Map<string, Uint8Array<ArrayBuffer>>;
  /** What is wrong with the files; nothing is stored unless this is empty. */
  problems: string[];
}

const imagePathsOf = (wb: Workbook) =>
  wb.parts.flatMap((p) => p.groups.flatMap((g) => (g.images ?? []).map((i) => workbookImagePath(i.src))));

/**
 * Read a lesson package: a .zip with "bai-<n>.json" files and their pictures
 * under "images/bai-<n>/". Null when it holds no lesson at all.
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
    names.filter((n) => /^images\/bai-\d+\/[\w.-]+$/u.test(n)).map((n) => [n.replace("images/", ""), new Uint8Array(files[n])]),
  );
  const problems: string[] = [];
  const workbooks = names
    .filter((n) => /^bai-\d+\.json$/u.test(n))
    .flatMap((name) => {
      let raw: unknown;
      try {
        raw = JSON.parse(strFromU8(files[name]));
      } catch {
        problems.push(`${name}: JSON`);
        return [];
      }
      const parsed = WorkbookSchema.safeParse(raw);
      if (!parsed.success) {
        problems.push(...parsed.error.issues.map((i) => `${name}: ${i.path.join(".")} ${i.message}`));
        return [];
      }
      const missing = imagePathsOf(parsed.data).filter((path) => !images.has(path));
      problems.push(
        ...workbookProblems(parsed.data).map((p) => `${name}: ${p}`),
        ...missing.map((path) => `${name}: ${path}`),
      );
      return [parsed.data];
    })
    .sort((a, b) => a.lesson - b.lesson);
  return workbooks.length + problems.length === 0 ? null : { workbooks, images, problems };
}

/** Store the lessons and their pictures; lessons already in the bank are replaced. */
export async function storeWorkbookPackage({ workbooks, images }: WorkbookPackage): Promise<void> {
  const supabase = getSupabase();
  // Pictures first, so no lesson is ever shown without them.
  const paths = [...new Set(workbooks.flatMap(imagePathsOf))];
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
  await supabase
    .from("workbooks")
    .upsert(
      workbooks.map((wb) => ({
        id: wb.id,
        lesson: wb.lesson,
        outline: workbookOutline(wb) as Json,
        content: wb as unknown as Json,
        updated_at: new Date().toISOString(),
      })),
    )
    .throwOnError();
}
