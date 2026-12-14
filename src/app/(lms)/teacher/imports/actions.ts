"use server";

import { revalidatePath } from "next/cache";
import { PDF_BUCKET } from "@/constants/app";
import { ROUTES } from "@/constants/routes";
import { DraftListSchema, StartImportSchema, type DraftQuestion, type StartImportInput } from "@/domain/schemas";
import { requireAdmin } from "@/lib/auth";
import { extractDrafts } from "@/lib/pdf/extract";

type Result<T = object> = ({ ok: true } & T) | { ok: false };

/** Read an uploaded PDF into draft questions (text parser first, AI if needed). */
export async function startImport(input: StartImportInput): Promise<Result<{ id: string }>> {
  const { supabase } = await requireAdmin();
  const parsed = StartImportSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { storagePath, fileName, ...defaults } = parsed.data;

  const { data: row, error } = await supabase
    .from("pdf_imports")
    .insert({ storage_path: storagePath, file_name: fileName, lesson: defaults.lesson, status: "extracting" })
    .select("id")
    .single();
  if (error || !row) return { ok: false };

  try {
    const { data: file, error: downloadError } = await supabase.storage.from(PDF_BUCKET).download(storagePath);
    if (downloadError || !file) throw downloadError ?? new Error("download failed");
    const result = await extractDrafts(new Uint8Array(await file.arrayBuffer()), defaults);
    await supabase
      .from("pdf_imports")
      .update({
        status: "draft",
        method: result.method,
        page_count: result.pageCount,
        drafts: result.drafts,
      })
      .eq("id", row.id);
  } catch (e) {
    await supabase
      .from("pdf_imports")
      .update({ status: "failed", error: e instanceof Error ? e.message : String(e) })
      .eq("id", row.id);
  }
  revalidatePath(ROUTES.teacherImports);
  return { ok: true, id: row.id };
}

export async function saveDrafts(importId: string, drafts: DraftQuestion[]): Promise<Result> {
  const { supabase } = await requireAdmin();
  const parsed = DraftListSchema.safeParse(drafts);
  if (!parsed.success) return { ok: false };
  const { error } = await supabase
    .from("pdf_imports")
    .update({ drafts: parsed.data })
    .eq("id", importId)
    .eq("status", "draft");
  return { ok: !error };
}

/** Copy reviewed drafts into the question bank and close the import. */
export async function publishImport(importId: string, drafts: DraftQuestion[]): Promise<Result> {
  const { supabase } = await requireAdmin();
  const parsed = DraftListSchema.safeParse(drafts);
  if (!parsed.success || parsed.data.length === 0) return { ok: false };

  const rows = parsed.data.map((d) => ({
    lesson: d.lesson,
    session: d.session,
    skill: d.skill,
    kind: d.kind,
    prompt: d.prompt,
    passage: d.passage ?? null,
    choices: d.kind === "choice" ? d.choices : null,
    correct_index: d.kind === "choice" ? d.correctIndex : null,
    accepted_answers: d.kind === "fill" ? d.acceptedAnswers : null,
    source: "pdf" as const,
    pdf_import_id: importId,
  }));
  // Mark first so a double click cannot publish the same drafts twice.
  const { data: claimed } = await supabase
    .from("pdf_imports")
    .update({ status: "published", drafts: parsed.data, published_at: new Date().toISOString() })
    .eq("id", importId)
    .eq("status", "draft")
    .select("id");
  if (!claimed?.length) return { ok: false };

  const { error } = await supabase.from("questions").insert(rows);
  if (error) {
    await supabase.from("pdf_imports").update({ status: "draft", published_at: null }).eq("id", importId);
    return { ok: false };
  }
  revalidatePath(ROUTES.teacherImports);
  return { ok: true };
}
