"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { inputClass } from "@/components/lms/fields";
import { BANK } from "@/constants/labels.vi";
import { packageLessonIds, readWorkbookPackage, storeWorkbookPackage } from "@/lib/workbook-upload";

/** Put lessons copied from the textbooks into the exercise bank, many at a time. */
export function WorkbookUpload() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const upload = useMutation({
    mutationFn: async (zip: File) => {
      const found = readWorkbookPackage(new Uint8Array(await zip.arrayBuffer()));
      if (!found || found.problems.length > 0) return found;
      const orphans = await storeWorkbookPackage(found);
      return { ...found, problems: orphans.map(BANK.uploadNoLesson) };
    },
    onSuccess: () =>
      Promise.all(
        [["workbooks"], ["exercise-bank"], ["assignments", "new"], ["workbook-image"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
  const { data: found } = upload;

  return (
    <form
      className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        if (file) upload.mutate(file);
      }}
    >
      <label className="space-y-1">
        <span className="font-bold">{BANK.uploadFile}</span>
        <input
          type="file"
          accept=".zip"
          required
          className={inputClass}
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            upload.reset();
          }}
        />
      </label>
      <button
        type="submit"
        className="pill bg-primary"
        disabled={!file || upload.isPending}
      >
        {upload.isPending ? BANK.uploading : BANK.upload}
      </button>
      <div
        role="status"
        className="md:col-span-2 empty:hidden"
      >
        {upload.isError && <p>{BANK.uploadFailed}</p>}
        {found === null && <p>{BANK.uploadBadFile}</p>}
        {found && found.problems.length === 0 && <p>{BANK.uploaded(packageLessonIds(found).length)}</p>}
        {found && found.problems.length > 0 && (
          <>
            <p>{BANK.uploadProblems}</p>
            <ul className="mt-2 max-h-64 list-disc overflow-y-auto pl-5 text-sm">
              {found.problems.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </form>
  );
}
