import { needsAiExtraction, parseTemplateText, type DraftDefaults } from "@/domain/pdf-template";
import type { ExtractPdfRequest, ExtractPdfResponse } from "@/domain/pdf-extract-api";
import type { DraftQuestion } from "@/domain/schemas";
import { callFunction } from "@/lib/supabase/functions";

export interface ExtractionResult {
  method: "text" | "ai";
  pageCount: number;
  drafts: DraftQuestion[];
}

/**
 * Hybrid extraction: free template parsing in the browser first, Claude AI
 * (in the `extract-pdf` Edge Function, which reads the uploaded copy) only
 * when needed.
 */
export async function extractDrafts(
  pdf: Uint8Array,
  storagePath: string,
  defaults: DraftDefaults,
): Promise<ExtractionResult> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const doc = await getDocumentProxy(pdf);
  const { totalPages, text } = await extractText(doc, { mergePages: true });
  const { drafts } = parseTemplateText(text, defaults);
  if (!needsAiExtraction(text, totalPages, drafts.length)) {
    return { method: "text", pageCount: totalPages, drafts };
  }
  const response = await callFunction<ExtractPdfResponse>("extract-pdf", {
    storagePath,
    defaults,
  } satisfies ExtractPdfRequest);
  if (!response.ok) throw new Error(response.reason);
  return { method: "ai", pageCount: totalPages, drafts: response.data.drafts };
}
