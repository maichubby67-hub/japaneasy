"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { BANK, LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { Loading } from "@/components/lms/Loading";
import { Ribbon } from "@/components/Ribbon";
import { formatDateTime } from "@/lib/format";
import { getSupabase } from "@/lib/supabase/client";
import { UploadForm } from "./UploadForm";
import { WorkbookUpload } from "./WorkbookUpload";

const TEMPLATE_EXAMPLE = `Bài 27
1. 日本語が＿＿＿。
A. はなせます
B. はなします
Đáp án: A
2. わたしは ピアノが ＿＿＿。
Đáp án: ひけます / 弾けます`;

async function loadImports() {
  const { data } = await getSupabase()
    .from("pdf_imports")
    .select("id, file_name, lesson, status, method, created_at")
    .order("created_at", { ascending: false })
    .throwOnError();
  return data;
}

export default function ImportsPage() {
  const { data: imports } = useQuery({ queryKey: ["imports"], queryFn: loadImports });
  if (!imports) return <Loading />;

  return (
    <>
      <section className="sticker space-y-4 p-6">
        <Ribbon n={1}>{BANK.uploadTitle}</Ribbon>
        <WorkbookUpload />
      </section>
      <section className="sticker space-y-4 p-6">
        <Ribbon n={2}>{LMS.importsTitle}</Ribbon>
        <UploadForm />
        <details>
          <summary className="cursor-pointer font-bold">{LMS.importTemplateTitle}</summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-2xl border-[3px] border-ink bg-bg p-4 font-body">
            {TEMPLATE_EXAMPLE}
          </pre>
        </details>
      </section>
      <section className="sticker space-y-3 p-6">
        <Ribbon n={3}>{LMS.reviewTitle}</Ribbon>
        {imports.length === 0 && <p>{LMS.importsEmpty}</p>}
        <ul className="space-y-2">
          {imports.map((imp) => (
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
