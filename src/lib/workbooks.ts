// Lesson homework: the lessons that ship with the site plus what the teacher uploaded.
import { useQuery } from "@tanstack/react-query";
import { WORKBOOK_IMAGE_BUCKET } from "@/constants/app";
import { WORKBOOKS } from "@/data/workbooks";
import type { Workbook } from "@/domain/workbook";
import { alignPartIds, mergeWorkbooks, UploadedPartSchema } from "@/domain/workbook-parts";
import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { ReadWorkbook } from "@/lib/workbook-file";

export async function loadWorkbooks(): Promise<Workbook[]> {
  const { data } = await getSupabase()
    .from("workbook_parts")
    .select("lesson, part_id, position, content")
    .throwOnError();
  const uploaded = data.flatMap((row) => {
    const part = UploadedPartSchema.safeParse(row);
    return part.success ? [part.data] : [];
  });
  return mergeWorkbooks(WORKBOOKS, uploaded);
}

/** Practice also works without the server: the shipped lessons are always there. */
async function loadPracticeWorkbooks(): Promise<readonly Workbook[]> {
  if (!isSupabaseConfigured()) return WORKBOOKS;
  return loadWorkbooks().catch((error: unknown) => {
    console.error("uploaded lessons are missing", error);
    return WORKBOOKS;
  });
}

/** `isLoading`: only the shipped lessons are known so far. */
export function usePracticeWorkbooks() {
  const { data = WORKBOOKS, isLoading } = useQuery({ queryKey: ["workbooks"], queryFn: loadPracticeWorkbooks });
  return { workbooks: data, isLoading };
}

/** Store the parts of an uploaded file. A part the lesson already has is replaced. */
export async function saveWorkbook({ workbook, pictures, fileName }: ReadWorkbook): Promise<void> {
  const supabase = getSupabase();
  const existing = (await loadWorkbooks()).find((w) => w.lesson === workbook.lesson);
  for (const { path, mime, bytes } of pictures) {
    const { error } = await supabase.storage
      .from(WORKBOOK_IMAGE_BUCKET)
      .upload(path, bytes, { contentType: mime, upsert: true });
    if (error) throw error;
  }
  const updatedAt = new Date().toISOString();
  await supabase
    .from("workbook_parts")
    .upsert(
      alignPartIds(existing, workbook.parts).map((part, i) => {
        const known = existing?.parts.findIndex((p) => p.id === part.id) ?? -1;
        return {
          lesson: workbook.lesson,
          part_id: part.id,
          position: known >= 0 ? known : (existing?.parts.length ?? 0) + i,
          content: part,
          file_name: fileName,
          updated_at: updatedAt,
        };
      }),
    )
    .throwOnError();
}

export interface UploadedFile {
  lesson: number;
  partId: string;
  title: string;
  fileName: string;
  updatedAt: string;
}

/** What the teacher uploaded, newest first. */
export async function loadUploads(): Promise<UploadedFile[]> {
  const { data } = await getSupabase()
    .from("workbook_parts")
    .select("lesson, part_id, title:content->>title, file_name, updated_at")
    .order("updated_at", { ascending: false })
    .order("position")
    .throwOnError();
  return data.map((row) => ({
    lesson: row.lesson,
    partId: row.part_id,
    title: row.title ?? row.part_id,
    fileName: row.file_name,
    updatedAt: row.updated_at,
  }));
}

/** Homework already given keeps its own copy, so only the bank and the practice pages lose the part. */
export async function deleteUpload({ lesson, partId }: Pick<UploadedFile, "lesson" | "partId">): Promise<void> {
  await getSupabase().from("workbook_parts").delete().eq("lesson", lesson).eq("part_id", partId).throwOnError();
}
