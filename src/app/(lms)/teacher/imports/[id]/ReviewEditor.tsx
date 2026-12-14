"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFieldArray, useForm, useWatch, type Control, type UseFormRegister } from "react-hook-form";
import { inputClass, LESSON_OPTIONS, SESSION_NUMBERS, SKILLS } from "@/components/lms/fields";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { choiceLines, draftToRow, rowsToDrafts, type DraftFormRow } from "@/domain/draft-form";
import type { DraftQuestion } from "@/domain/schemas";
import { publishImport, saveDrafts } from "../actions";

interface FormValues {
  rows: DraftFormRow[];
}

interface Props {
  importId: string;
  initialDrafts: DraftQuestion[];
  defaults: Pick<DraftFormRow, "lesson" | "session" | "skill">;
}

function CorrectChoiceSelect({
  control,
  register,
  index,
}: {
  control: Control<FormValues>;
  register: UseFormRegister<FormValues>;
  index: number;
}) {
  const text = useWatch({ control, name: `rows.${index}.choicesText` });
  const options = choiceLines(text ?? "");
  return (
    <label className="space-y-1">
      <span className="font-bold">{LMS.correctChoice}</span>
      <select
        className={inputClass}
        {...register(`rows.${index}.correctIndex`, { valueAsNumber: true })}
      >
        {options.map((c, i) => (
          <option
            key={i}
            value={i}
          >
            {`${LMS.choiceLetter(i)}. ${c}`}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ReviewEditor({ importId, initialDrafts, defaults }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const { control, register, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: { rows: initialDrafts.map(draftToRow) },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "rows" });
  const kinds = useWatch({ control, name: "rows" });

  async function run(rows: DraftFormRow[], action: typeof saveDrafts) {
    const converted = rowsToDrafts(rows);
    if (!converted.ok) {
      setMessage(`${LMS.errorGeneric} (${converted.invalid.map(LMS.questionN).join(", ")})`);
      return false;
    }
    const result = await action(importId, converted.drafts);
    setMessage(result.ok ? null : LMS.errorGeneric);
    return result.ok;
  }

  const onSave = handleSubmit(async ({ rows }) => {
    if (await run(rows, saveDrafts)) setMessage(LMS.saved);
  });
  const onPublish = handleSubmit(async ({ rows }) => {
    if (await run(rows, publishImport)) {
      router.push(ROUTES.teacherImports);
      router.refresh();
    }
  });

  return (
    <form className="space-y-4">
      <p className="font-bold">{LMS.reviewCount(fields.length)}</p>
      {fields.map((field, i) => (
        <fieldset
          key={field.id}
          className="sticker grid gap-3 p-4 md:grid-cols-4"
        >
          <legend className="rounded-full border-[3px] border-ink bg-accent px-3 font-bold">
            {LMS.questionN(i + 1)}
          </legend>
          <select
            aria-label={LMS.kinds.choice}
            className={inputClass}
            {...register(`rows.${i}.kind`)}
          >
            <option value="choice">{LMS.kinds.choice}</option>
            <option value="fill">{LMS.kinds.fill}</option>
          </select>
          <select
            aria-label={LMS.importLesson}
            className={inputClass}
            {...register(`rows.${i}.lesson`, { valueAsNumber: true })}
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
          <select
            aria-label={LMS.importSession}
            className={inputClass}
            {...register(`rows.${i}.session`, { valueAsNumber: true })}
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
          <select
            aria-label={LMS.importSkill}
            className={inputClass}
            {...register(`rows.${i}.skill`)}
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
          <label className="space-y-1 md:col-span-4">
            <span className="font-bold">{LMS.prompt}</span>
            <textarea
              rows={2}
              className={`${inputClass} font-jp`}
              {...register(`rows.${i}.prompt`)}
            />
          </label>
          <label className="space-y-1 md:col-span-4">
            <span className="font-bold">{LMS.passage}</span>
            <textarea
              rows={2}
              className={inputClass}
              {...register(`rows.${i}.passage`)}
            />
          </label>
          {kinds?.[i]?.kind === "fill" ? (
            <label className="space-y-1 md:col-span-4">
              <span className="font-bold">{LMS.acceptedAnswers}</span>
              <textarea
                rows={2}
                className={inputClass}
                {...register(`rows.${i}.acceptedText`)}
              />
            </label>
          ) : (
            <>
              <label className="space-y-1 md:col-span-3">
                <span className="font-bold">{LMS.choices}</span>
                <textarea
                  rows={4}
                  className={inputClass}
                  {...register(`rows.${i}.choicesText`)}
                />
              </label>
              <CorrectChoiceSelect
                control={control}
                register={register}
                index={i}
              />
            </>
          )}
          <div className="md:col-span-4">
            <button
              type="button"
              className="pill bg-surface text-sm"
              onClick={() => remove(i)}
            >
              <Trash2 aria-hidden />
              {LMS.removeQuestion}
            </button>
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="pill bg-surface"
          onClick={() =>
            append({
              ...defaults,
              kind: "choice",
              prompt: "",
              passage: "",
              choicesText: "",
              correctIndex: 0,
              acceptedText: "",
            })
          }
        >
          <Plus aria-hidden />
          {LMS.addQuestion}
        </button>
        <button
          type="button"
          className="pill bg-accent"
          disabled={formState.isSubmitting}
          onClick={onSave}
        >
          {formState.isSubmitting ? LMS.saving : LMS.saveDrafts}
        </button>
        <button
          type="button"
          className="pill bg-primary"
          disabled={formState.isSubmitting || fields.length === 0}
          onClick={onPublish}
        >
          {formState.isSubmitting ? LMS.publishing : LMS.publish}
        </button>
      </div>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
