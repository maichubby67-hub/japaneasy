"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileUp, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BYTES_PER_MB, WORKBOOK_FILE_ACCEPT, WORKBOOK_FILE_MAX_MB } from "@/constants/app";
import { BANK, WORKBOOK_UPLOAD } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { Workbook } from "@/domain/workbook";
import { alignPartIds } from "@/domain/workbook-parts";
import { loadTokenizer } from "@/lib/tokenizer";
import { readWorkbookFiles, WorkbookFileError, type ReadWorkbook } from "@/lib/workbook-file";
import { loadWorkbooks, saveWorkbook } from "@/lib/workbooks";

const NOTE_BLOCK = "rounded-2xl border-[1.5px] border-[color:var(--paper-frame)] bg-[color:var(--paper-note)] px-4 py-3";

async function pictureSize(picture: Blob) {
  const bitmap = await createImageBitmap(picture);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

async function readFiles(files: File[]): Promise<{ read: ReadWorkbook[]; existing: Workbook[] }> {
  const [tokenize, existing, entries] = await Promise.all([
    loadTokenizer(),
    loadWorkbooks(),
    Promise.all(files.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }))),
  ]);
  return { read: await readWorkbookFiles(entries, { tokenize, measure: pictureSize }), existing };
}

function readProblem(error: Error): string {
  if (!(error instanceof WorkbookFileError)) return WORKBOOK_UPLOAD.readFailed;
  return WORKBOOK_UPLOAD.problems[error.problem](error.where);
}

/** What one file holds, before it is stored. */
function FileSummary({ file, existing }: { file: ReadWorkbook; existing: Workbook | undefined }) {
  const known = new Set(existing?.parts.map((p) => p.id));
  return (
    <div className={`space-y-1 ${NOTE_BLOCK}`}>
      <h2 className="text-lg font-bold">{file.workbook.title}</h2>
      <ul>
        {alignPartIds(existing, file.workbook.parts).map((part) => (
          <li
            key={part.id}
            className="flex flex-wrap items-center gap-x-3"
          >
            <span>{part.title}</span>
            <span className="text-sm text-muted">
              {BANK.count(part.groups.length, part.groups.reduce((sum, g) => sum + g.items.length, 0))}
            </span>
            {known.has(part.id) && <span className="chip bg-[color:var(--pick)]">{WORKBOOK_UPLOAD.replaces}</span>}
          </li>
        ))}
      </ul>
      {file.leftOut.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer">{WORKBOOK_UPLOAD.leftOut(file.leftOut.length)}</summary>
          <ul className="list-disc pl-5">
            {file.leftOut.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

/** Pick homework files, see what is in them, then store them in the exercise bank. */
export function UploadForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tooBig, setTooBig] = useState(false);
  const reading = useMutation({ mutationFn: readFiles });
  const saving = useMutation({
    mutationFn: async (files: ReadWorkbook[]) => {
      for (const file of files) await saveWorkbook(file);
    },
    onSuccess: async (_, files) => {
      await queryClient.invalidateQueries();
      router.push(ROUTES.teacherExercisesOf(files[0].workbook.lesson));
    },
  });

  function pick(input: HTMLInputElement) {
    const files = [...(input.files ?? [])];
    // Lets the same file be picked again after it was corrected.
    input.value = "";
    if (files.length === 0) return;
    saving.reset();
    reading.reset();
    const oversized = files.some((f) => f.size > WORKBOOK_FILE_MAX_MB * BYTES_PER_MB);
    setTooBig(oversized);
    if (!oversized) reading.mutate(files);
  }

  const problem =
    (tooBig && WORKBOOK_UPLOAD.tooBig(WORKBOOK_FILE_MAX_MB)) ||
    (reading.error && readProblem(reading.error)) ||
    (saving.error && WORKBOOK_UPLOAD.saveFailed);
  const busy = reading.isPending || saving.isPending;

  return (
    <div className="space-y-3">
      {reading.data?.read.map((file, i) => (
        <FileSummary
          key={i}
          file={file}
          existing={reading.data.existing.find((w) => w.lesson === file.workbook.lesson)}
        />
      ))}
      {problem && (
        <p
          role="alert"
          className="font-bold"
        >
          {problem}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {reading.data && (
          <button
            type="button"
            className="pill bg-primary"
            disabled={busy}
            onClick={() => saving.mutate(reading.data.read)}
          >
            <Save
              aria-hidden
              size={18}
            />
            {saving.isPending ? WORKBOOK_UPLOAD.saving : WORKBOOK_UPLOAD.save}
          </button>
        )}
        <label
          className={`pill cursor-pointer has-focus-visible:outline-2 ${reading.data ? "bg-surface" : "bg-primary"} ${busy ? "opacity-50" : ""}`}
        >
          <FileUp
            aria-hidden
            size={18}
          />
          {reading.isPending
            ? WORKBOOK_UPLOAD.reading
            : reading.data
              ? WORKBOOK_UPLOAD.pickOther
              : WORKBOOK_UPLOAD.pick}
          <input
            type="file"
            accept={WORKBOOK_FILE_ACCEPT}
            multiple
            disabled={busy}
            className="sr-only"
            onChange={(e) => pick(e.target)}
          />
        </label>
      </div>
    </div>
  );
}
