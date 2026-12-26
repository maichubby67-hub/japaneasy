import { WORKBOOK_IMAGE_BUCKET } from "@/constants/app";
import { withBasePath } from "./base-path";
import { getSupabaseConfig } from "./supabase/config";

/** Address of an exercise picture: uploaded ones are in Supabase Storage, shipped ones under /public. */
export function workbookImageUrl(src: string): string {
  const uploaded = src.startsWith(`/${WORKBOOK_IMAGE_BUCKET}/`);
  return uploaded ? `${getSupabaseConfig()?.url ?? ""}/storage/v1/object/public${src}` : withBasePath(src);
}
