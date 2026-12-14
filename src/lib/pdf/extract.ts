import "server-only";
import { extractText, getDocumentProxy } from "unpdf";
import { needsAiExtraction, parseTemplateText, type DraftDefaults } from "@/domain/pdf-template";
import type { DraftQuestion } from "@/domain/schemas";
import { extractWithAi } from "./extract-ai";

export interface ExtractionResult {
  method: "text" | "ai";
  pageCount: number;
  drafts: DraftQuestion[];
}

/** Hybrid extraction: free template parsing first, Claude AI only when needed. */
export async function extractDrafts(pdf: Uint8Array, defaults: DraftDefaults): Promise<ExtractionResult> {
  // pdf.js may detach the buffer it reads, so give it a copy and keep `pdf` for the AI path.
  const doc = await getDocumentProxy(new Uint8Array(pdf));
  const { totalPages, text } = await extractText(doc, { mergePages: true });
  const { drafts } = parseTemplateText(text, defaults);
  if (!needsAiExtraction(text, totalPages, drafts.length)) {
    return { method: "text", pageCount: totalPages, drafts };
  }
  return { method: "ai", pageCount: totalPages, drafts: await extractWithAi(pdf, defaults) };
}
