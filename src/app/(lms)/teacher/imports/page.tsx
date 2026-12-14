import Link from "next/link";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { Ribbon } from "@/components/Ribbon";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { UploadForm } from "./UploadForm";

// Must be a literal: Next.js reads segment config statically (= PDF_IMPORT_MAX_DURATION_SECONDS).
export const maxDuration = 300;

const TEMPLATE_EXAMPLE = `Bài 27
1. 日本語が＿＿＿。
A. はなせます
B. はなします
Đáp án: A
2. わたしは ピアノが ＿＿＿。
Đáp án: ひけます / 弾けます`;

export default async function ImportsPage() {
  const { supabase } = await requireAdmin();
  const config = getSupabaseConfig()!;
  const { data: imports } = await supabase
    .from("pdf_imports")
    .select("id, file_name, lesson, status, method, created_at")
    .order("created_at", { ascending: false });

  return (
    <>
      <section className="sticker space-y-4 p-6">
        <Ribbon n={1}>{LMS.importsTitle}</Ribbon>
        <p>{LMS.importsIntro}</p>
        <UploadForm
          url={config.url}
          publishableKey={config.publishableKey}
        />
        <details>
          <summary className="cursor-pointer font-bold">{LMS.importTemplateTitle}</summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-2xl border-[3px] border-ink bg-bg p-4 font-body">
            {TEMPLATE_EXAMPLE}
          </pre>
        </details>
      </section>
      <section className="sticker space-y-3 p-6">
        <Ribbon n={2}>{LMS.reviewTitle}</Ribbon>
        {!imports?.length && <p>{LMS.importsEmpty}</p>}
        <ul className="space-y-2">
          {imports?.map((imp) => (
            <li key={imp.id}>
              <Link
                href={ROUTES.teacherImport(imp.id)}
                className="choice flex flex-wrap items-center gap-3"
              >
                <span className="font-bold">{imp.file_name}</span>
                {imp.lesson && <span className="text-sm">{LMS.lessonLabel(imp.lesson)}</span>}
                {imp.method && <span className="text-sm">{LMS.importMethod[imp.method]}</span>}
                <span className="ml-auto text-sm">{formatDateTime(imp.created_at)}</span>
                <span className="rounded-full border-[3px] border-ink bg-accent px-3 text-sm">
                  {LMS.importStatus[imp.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
