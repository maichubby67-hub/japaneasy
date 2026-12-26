"use client";

import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { Loading } from "@/components/lms/Loading";
import { Ribbon } from "@/components/Ribbon";
import { N4_FIRST_LESSON } from "@/constants/app";
import { LMS } from "@/constants/labels.vi";
import { DraftListSchema } from "@/domain/schemas";
import { getSupabase } from "@/lib/supabase/client";
import { useIdParam } from "@/lib/use-id-param";
import { ReviewEditor } from "./ReviewEditor";

async function loadImport(id: string) {
  const { data } = await getSupabase().from("pdf_imports").select("*").eq("id", id).maybeSingle().throwOnError();
  return data;
}

export default function ImportReviewPage() {
  const id = useIdParam();
  const { data: imp } = useQuery({
    queryKey: ["imports", id],
    queryFn: () => loadImport(id),
    // The editor starts from these drafts: always open the latest, never swap them mid-edit.
    gcTime: 0,
    staleTime: Infinity,
  });
  if (imp === undefined) return <Loading />;
  if (imp === null) notFound();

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
