"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Download, Trash2 } from "lucide-react";
import Link from "next/link";
import { Loading } from "@/components/lms/Loading";
import { BANK, WORKBOOK_UPLOAD } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { withBasePath } from "@/lib/base-path";
import { formatDateTime } from "@/lib/format";
import { useTwoTaps } from "@/lib/use-two-taps";
import { deleteUpload, loadUploads, type UploadedFile } from "@/lib/workbooks";
import { UploadForm } from "./UploadForm";

function UploadRow({ upload, onRemove }: { upload: UploadedFile; onRemove: () => void }) {
  const { asking, onClick, onBlur } = useTwoTaps(onRemove);
  return (
    <li className="flex flex-wrap items-center gap-x-3 border-t border-[color:var(--line)] py-1.5">
      <Link
        href={ROUTES.workbookPart(upload.lesson, upload.partId)}
        className="font-bold underline-offset-4 hover:underline"
      >
        {BANK.lesson(upload.lesson)} · {upload.title}
      </Link>
      <span className="text-sm text-muted">
        {upload.fileName} · {formatDateTime(upload.updatedAt)}
      </span>
      <button
        type="button"
        aria-label={asking ? undefined : WORKBOOK_UPLOAD.remove}
        title={WORKBOOK_UPLOAD.remove}
        className={asking ? "pill bg-surface text-sm" : "grid size-9 place-items-center rounded-full hover:bg-[color:var(--petal)]"}
        onClick={onClick}
        onBlur={onBlur}
      >
        {asking ? (
          WORKBOOK_UPLOAD.removeQuestion
        ) : (
          <Trash2
            aria-hidden
            size={16}
          />
        )}
      </button>
    </li>
  );
}

/** Homework files prepared elsewhere (md, json, zip) become exercises of the bank. */
export default function ImportsPage() {
  const queryClient = useQueryClient();
  const { data: uploads } = useQuery({ queryKey: ["uploads"], queryFn: loadUploads });
  const removal = useMutation({ mutationFn: deleteUpload, onSuccess: () => queryClient.invalidateQueries() });
  if (!uploads) return <Loading />;

  return (
    <section className="panel mx-auto max-w-3xl space-y-4 p-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <nav
          aria-label={BANK.path}
          className="flex flex-wrap items-center gap-2 font-head text-fluid-h1"
        >
          <Link
            href={ROUTES.teacherExercises}
            className="text-muted underline-offset-4 hover:underline"
          >
            {BANK.title}
          </Link>
          <ChevronRight aria-hidden />
          <h1>{WORKBOOK_UPLOAD.title}</h1>
        </nav>
        <a
          href={withBasePath(`/${WORKBOOK_UPLOAD.guideFile}`)}
          download
          className="flex items-center gap-1 text-sm underline underline-offset-4"
        >
          <Download
            aria-hidden
            size={16}
          />
          {WORKBOOK_UPLOAD.guide}
        </a>
      </div>
      <UploadForm />
      {uploads.length > 0 && (
        <div>
          <h2 className="pb-1 font-bold">{WORKBOOK_UPLOAD.uploaded}</h2>
          <ul>
            {uploads.map((u) => (
              <UploadRow
                key={`${u.lesson}/${u.partId}`}
                upload={u}
                onRemove={() => removal.mutate(u)}
              />
            ))}
          </ul>
          {removal.isError && <p role="alert">{WORKBOOK_UPLOAD.saveFailed}</p>}
        </div>
      )}
    </section>
  );
}
