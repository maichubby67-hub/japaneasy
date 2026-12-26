import { DraftListSchema, StartImportSchema, type DraftQuestion, type StartImportInput } from "@/domain/schemas";
import { extractDrafts } from "@/lib/pdf/extract";
import { getSupabase } from "@/lib/supabase/client";

type Result<T = object> = ({ ok: true } & T) | { ok: false };

/** Read a PDF, already uploaded to `storagePath`, into draft questions (text parser first, AI if needed). */
export async function startImport(file: File, input: StartImportInput): Promise<Result<{ id: string }>> {
  const supabase = getSupabase();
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
    const result = await extractDrafts(new Uint8Array(await file.arrayBuffer()), storagePath, defaults);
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
  return { ok: true, id: row.id };
}

export async function saveDrafts(importId: string, drafts: DraftQuestion[]): Promise<Result> {
  const supabase = getSupabase();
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
  const supabase = getSupabase();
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
  return { ok: true };
}
