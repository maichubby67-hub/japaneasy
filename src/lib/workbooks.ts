"use client";

import { queryOptions } from "@tanstack/react-query";
import {
  WORKBOOK_IMAGE_BUCKET,
  WORKBOOK_IMAGE_LINK_SECONDS,
  WORKBOOK_IMAGE_PREFIX,
  WORKBOOK_IMAGE_STALE_MS,
} from "@/constants/app";
import { WorkbookOutlineSchema, WorkbookSchema, type Workbook, type WorkbookOutline } from "@/domain/workbook";
import { getSupabase } from "@/lib/supabase/client";

/** Every lesson without its questions, in lesson order. */
export async function loadWorkbookOutlines(): Promise<WorkbookOutline[]> {
  const { data } = await getSupabase().from("workbooks").select("outline").order("lesson").throwOnError();
  return data.map((row) => WorkbookOutlineSchema.parse(row.outline));
}

/** Whole lessons, in lesson order. Unknown ids are left out. */
export async function loadWorkbooks(ids: readonly string[]): Promise<Workbook[]> {
  if (ids.length === 0) return [];
  const { data } = await getSupabase()
    .from("workbooks")
    .select("content")
    .in("id", ids)
    .order("lesson")
    .throwOnError();
  return data.map((row) => WorkbookSchema.parse(row.content));
}

export const workbookOutlinesQuery = queryOptions({ queryKey: ["workbooks"], queryFn: loadWorkbookOutlines });

export const workbookQuery = (id: string) =>
  queryOptions({
    queryKey: ["workbooks", id],
    queryFn: async () => (await loadWorkbooks([id])).at(0) ?? null,
  });

/** Path in the picture bucket of a picture named in a workbook. */
export function workbookImagePath(src: string): string {
  return src.replace(WORKBOOK_IMAGE_PREFIX, "");
}

/** A link that opens one textbook picture for a while. */
export const workbookImageQuery = (src: string) =>
  queryOptions({
    queryKey: ["workbook-image", src],
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .storage.from(WORKBOOK_IMAGE_BUCKET)
        .createSignedUrl(workbookImagePath(src), WORKBOOK_IMAGE_LINK_SECONDS);
      if (error) throw error;
      return data.signedUrl;
    },
    staleTime: WORKBOOK_IMAGE_STALE_MS,
    // A missing picture must not take the questions down with it.
    throwOnError: false,
  });
