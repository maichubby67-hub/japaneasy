// Reads a scanned or free-form PDF with Claude. The API key stays here, as the
// project secret ANTHROPIC_API_KEY. Only the teacher may call it.
// Deployed code is the bundle made by `npm run build:functions`.
import { withSupabase } from "@supabase/server";
import { PDF_BUCKET, PDF_SIGNED_URL_SECONDS } from "@/constants/app";
import type { FunctionErrorResponse } from "@/domain/homework-api";
import { ExtractPdfRequestSchema, type ExtractPdfResponse } from "@/domain/pdf-extract-api";
import type { Database } from "@/lib/supabase/database.types";
import { extractWithAi } from "./extract-ai";

const STATUS = { badRequest: 400, forbidden: 403, serverError: 500 } as const;

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
}

const handler = {
  fetch: withSupabase<Database>({ auth: "user" }, async (request, { supabase }) => {
    const parsed = ExtractPdfRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(STATUS.badRequest, "invalid request");
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (!isAdmin) return fail(STATUS.forbidden, "teacher only");

    const { storagePath, defaults } = parsed.data;
    const { data: signed, error } = await supabase.storage
      .from(PDF_BUCKET)
      .createSignedUrl(storagePath, PDF_SIGNED_URL_SECONDS);
    if (error) return fail(STATUS.badRequest, error.message);
    try {
      const drafts = await extractWithAi(signed.signedUrl, defaults);
      return Response.json({ drafts } satisfies ExtractPdfResponse);
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      console.error("extractWithAi failed", { reason });
      return fail(STATUS.serverError, reason);
    }
  }),
};

export default handler;
