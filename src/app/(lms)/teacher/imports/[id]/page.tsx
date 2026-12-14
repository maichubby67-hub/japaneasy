import { notFound } from "next/navigation";
import { N4_FIRST_LESSON } from "@/constants/app";
import { LMS } from "@/constants/labels.vi";
import { Ribbon } from "@/components/Ribbon";
import { DraftListSchema } from "@/domain/schemas";
import { requireAdmin } from "@/lib/auth";
import { ReviewEditor } from "./ReviewEditor";

export default async function ImportReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: imp } = await supabase.from("pdf_imports").select("*").eq("id", id).maybeSingle();
  if (!imp) notFound();

  const drafts = DraftListSchema.safeParse(imp.drafts);
  const list = drafts.success ? drafts.data : [];
  const first = list[0];

  return (
    <section className="sticker space-y-4 p-6">
      <Ribbon n={2}>{`${LMS.reviewTitle} · ${imp.file_name}`}</Ribbon>
      <p>
        {LMS.importStatus[imp.status]}
        {imp.method && ` · ${LMS.importMethod[imp.method]}`}
      </p>
      {imp.status === "failed" && <p role="alert">{imp.error ?? LMS.errorGeneric}</p>}
      {imp.status === "published" && <p>{LMS.published}</p>}
      {imp.status === "draft" && (
        <>
          <p>{list.length ? LMS.reviewIntro : LMS.noDrafts}</p>
          <ReviewEditor
            importId={imp.id}
            initialDrafts={list}
            defaults={{
              lesson: first?.lesson ?? imp.lesson ?? N4_FIRST_LESSON,
              session: first?.session ?? 1,
              skill: first?.skill ?? "grammar",
            }}
          />
        </>
      )}
    </section>
  );
}
