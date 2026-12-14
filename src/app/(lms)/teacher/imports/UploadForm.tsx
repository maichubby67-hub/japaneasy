"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { BYTES_PER_MB, N4_FIRST_LESSON, PDF_BUCKET, PDF_MAX_MB } from "@/constants/app";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { Skill } from "@/domain/types";
import { inputClass, LESSON_OPTIONS, SESSION_NUMBERS, SKILLS } from "@/components/lms/fields";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { startImport } from "./actions";

interface FormValues {
  files: FileList;
  lesson: number;
  session: 1 | 2;
  skill: Skill;
}

const PDF_MIME = "application/pdf";

export function UploadForm({ url, publishableKey }: { url: string; publishableKey: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    defaultValues: { lesson: N4_FIRST_LESSON, session: 1, skill: "grammar" },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    const file = values.files?.[0];
    if (!file || file.type !== PDF_MIME) return setError(LMS.fileNotPdf);
    if (file.size > PDF_MAX_MB * BYTES_PER_MB) return setError(LMS.fileTooBig(PDF_MAX_MB));

    const supabase = createBrowserSupabase(url, publishableKey);
    const storagePath = `${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from(PDF_BUCKET)
      .upload(storagePath, file, { contentType: PDF_MIME });
    if (uploadError) return setError(LMS.errorGeneric);

    const result = await startImport({
      storagePath,
      fileName: file.name,
      lesson: Number(values.lesson),
      session: Number(values.session) as 1 | 2,
      skill: values.skill,
    });
    if (!result.ok) return setError(LMS.errorGeneric);
    router.push(ROUTES.teacherImport(result.id));
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="grid gap-4 md:grid-cols-4"
    >
      <label className="space-y-1 md:col-span-4">
        <span className="font-bold">{LMS.pdfFile}</span>
        <input
          type="file"
          accept={PDF_MIME}
          className={inputClass}
          {...register("files", { required: true })}
        />
      </label>
      <label className="space-y-1">
        <span className="font-bold">{LMS.importLesson}</span>
        <select
          className={inputClass}
          {...register("lesson")}
        >
          {LESSON_OPTIONS.map((n) => (
            <option
              key={n}
              value={n}
            >
              {LMS.lessonLabel(n)}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="font-bold">{LMS.importSession}</span>
        <select
          className={inputClass}
          {...register("session")}
        >
          {SESSION_NUMBERS.map((n) => (
            <option
              key={n}
              value={n}
            >
              {LMS.sessionLabel(n)}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="font-bold">{LMS.importSkill}</span>
        <select
          className={inputClass}
          {...register("skill")}
        >
          {SKILLS.map((s) => (
            <option
              key={s}
              value={s}
            >
              {LMS.skills[s]}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end">
        <button
          type="submit"
          className="pill bg-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? LMS.uploading : LMS.upload}
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="md:col-span-4"
        >
          {error}
        </p>
      )}
    </form>
  );
}
