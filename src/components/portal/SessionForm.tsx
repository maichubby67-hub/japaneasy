"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { inputClass, LESSON_OPTIONS, SESSION_NUMBERS } from "@/components/lms/fields";
import { MATERIAL_KINDS, N4_FIRST_LESSON, N5_FIRST_LESSON } from "@/constants/app";
import { LMS, PORTAL } from "@/constants/labels.vi";
import { ClassSessionFormSchema, type ClassSessionForm } from "@/domain/schemas";
import type { IsoDate } from "@/domain/types";
import { saveClassSession, type CalendarClass, type CalendarSession } from "@/lib/teacher-calendar";

interface Props {
  classes: CalendarClass[];
  /** Session being edited; null adds a new one on `day`. */
  session: CalendarSession | null;
  day: IsoDate;
  onSaved: (id: string, day: IsoDate) => void;
  onCancel: () => void;
}

const firstLessonOf = (level: string | undefined) => (level === "N4" ? N4_FIRST_LESSON : N5_FIRST_LESSON);

/** Add or edit one teaching session with its slide and document links. */
export function SessionForm({ classes, session, day, onSaved, onCancel }: Props) {
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, setValue, getValues, formState } = useForm<ClassSessionForm>({
    resolver: zodResolver(ClassSessionFormSchema),
    defaultValues: session
      ? {
          classId: session.classId,
          lesson: session.lesson,
          sessionNo: session.sessionNo as ClassSessionForm["sessionNo"],
          teachDate: session.teachDate,
          content: session.content,
          materials: session.materials.map(({ id, kind, title, url }) => ({ id, kind, title, url })),
        }
      : {
          classId: classes[0]?.id,
          lesson: firstLessonOf(classes[0]?.level),
          sessionNo: 1,
          teachDate: day,
          content: PORTAL.sessionTopics[1],
          materials: [],
        },
  });
  const materials = useFieldArray({ control, name: "materials", keyName: "key" });
  const classId = useWatch({ control, name: "classId" });
  const level = classes.find((c) => c.id === classId)?.level;
  const lessons = LESSON_OPTIONS.filter((n) => (n >= N4_FIRST_LESSON) === (level === "N4"));

  /** Keep the usual topic in step with the session number until the teacher writes their own. */
  function suggestTopic(sessionNo: ClassSessionForm["sessionNo"]) {
    const topics: readonly string[] = Object.values(PORTAL.sessionTopics);
    if (topics.includes(getValues("content"))) setValue("content", PORTAL.sessionTopics[sessionNo]);
  }

  async function onSubmit(values: ClassSessionForm) {
    setError(null);
    const result = await saveClassSession(session?.id ?? null, values);
    if (result.ok) return onSaved(result.id, values.teachDate);
    setError({ invalid: PORTAL.formInvalid, exists: PORTAL.sessionExists, failed: LMS.errorGeneric }[result.reason]);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () => setError(PORTAL.formInvalid))}
      className="panel space-y-4 p-5"
    >
      <h2 className="font-head text-fluid-h2">{session ? PORTAL.formEdit : PORTAL.formNew}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1">
          <span className="font-bold">{PORTAL.class}</span>
          <select
            className={inputClass}
            {...register("classId", {
              onChange: (e) =>
                setValue("lesson", firstLessonOf(classes.find((c) => c.id === e.target.value)?.level)),
            })}
          >
            {classes.map((c) => (
              <option
                key={c.id}
                value={c.id}
              >
                {`${c.name} · ${c.level}`}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="font-bold">{PORTAL.lesson}</span>
          <select
            className={inputClass}
            {...register("lesson", { valueAsNumber: true })}
          >
            {lessons.map((n) => (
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
          <span className="font-bold">{PORTAL.session}</span>
          <select
            className={inputClass}
            {...register("sessionNo", {
              valueAsNumber: true,
              onChange: (e) => suggestTopic(Number(e.target.value) as ClassSessionForm["sessionNo"]),
            })}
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
          <span className="font-bold">{PORTAL.date}</span>
          <input
            type="date"
            required
            className={inputClass}
            {...register("teachDate")}
          />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="font-bold">{PORTAL.content}</span>
        <textarea
          rows={2}
          placeholder={PORTAL.contentPlaceholder}
          className={inputClass}
          {...register("content")}
        />
      </label>

      <fieldset className="space-y-2">
        <legend className="font-bold">{PORTAL.materials}</legend>
        {materials.fields.map((field, i) => (
          <div
            key={field.key}
            className="grid items-center gap-2 sm:grid-cols-[9rem_1fr_1.5fr_auto]"
          >
            <select
              aria-label={PORTAL.materialKind}
              className={inputClass}
              {...register(`materials.${i}.kind`)}
            >
              {MATERIAL_KINDS.map((kind) => (
                <option
                  key={kind}
                  value={kind}
                >
                  {PORTAL.materialKinds[kind]}
                </option>
              ))}
            </select>
            <input
              aria-label={PORTAL.materialTitle}
              placeholder={PORTAL.materialTitle}
              className={inputClass}
              {...register(`materials.${i}.title`)}
            />
            <input
              type="url"
              aria-label={PORTAL.materialUrl}
              placeholder={PORTAL.materialUrl}
              className={inputClass}
              {...register(`materials.${i}.url`)}
            />
            <button
              type="button"
              aria-label={PORTAL.removeMaterial}
              title={PORTAL.removeMaterial}
              className="pill bg-surface px-3"
              onClick={() => materials.remove(i)}
            >
              <X
                aria-hidden
                size={18}
              />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="pill bg-surface text-sm"
          onClick={() => materials.append({ id: crypto.randomUUID(), kind: "slide", title: "", url: "" })}
        >
          <Plus
            aria-hidden
            size={16}
          />
          {PORTAL.addMaterial}
        </button>
      </fieldset>

      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="pill bg-primary"
          disabled={formState.isSubmitting}
        >
          {formState.isSubmitting ? LMS.saving : LMS.save}
        </button>
        <button
          type="button"
          className="pill bg-surface"
          onClick={onCancel}
        >
          {LMS.cancel}
        </button>
      </div>
    </form>
  );
}
