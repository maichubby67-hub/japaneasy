"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { inputClass, LESSON_OPTIONS } from "@/components/lms/fields";
import { DEFAULT_DUE_TIME, N4_FIRST_LESSON } from "@/constants/app";
import { LMS, PORTAL } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { dayMonth, nextSessionDay } from "@/domain/calendar";
import { isFutureDate } from "@/domain/homework";
import type { AssignmentTarget, Skill } from "@/domain/types";
import type { Tables } from "@/lib/supabase/database.types";
import { createAssignment } from "../actions";

export interface BankQuestion {
  id: string;
  lesson: number;
  session: number;
  skill: Skill;
  kind: Tables<"questions">["kind"];
  prompt: string;
}

export interface TeachingSessionOption {
  id: string;
  classId: string;
  className: string;
  lesson: number;
  sessionNo: number;
  teachDate: string;
}

interface Props {
  questions: BankQuestion[];
  classes: { id: string; name: string }[];
  students: { id: string; name: string }[];
  sessions: TeachingSessionOption[];
  /** Teaching session the form was opened from; prefills lesson, class and link. */
  initialSessionId: string | null;
  /** Lesson picked in the exercise bank. */
  initialLesson: number | null;
}

interface FormValues {
  title: string;
  lesson: number;
  dueAt: string; // datetime-local, in the browser's (Vietnam) time zone
  classSessionId: string;
  questionIds: string[];
  classIds: string[];
  studentIds: string[];
}

export function AssignmentForm({ questions, classes, students, sessions, initialSessionId, initialLesson }: Props) {
  const router = useRouter();
  const initialSession = sessions.find((s) => s.id === initialSessionId);
  /** Homework of a session is due at that class's next session, when it is known. */
  function suggestedDue(session: TeachingSessionOption | undefined): string {
    const day = session && nextSessionDay(sessions, session.classId, session.teachDate);
    const due = day ? `${day}T${DEFAULT_DUE_TIME}` : "";
    return due && isFutureDate(new Date(due)) ? due : "";
  }
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, control, setValue, formState } = useForm<FormValues>({
    defaultValues: {
      title: "",
      lesson: initialSession?.lesson ?? initialLesson ?? N4_FIRST_LESSON,
      dueAt: suggestedDue(initialSession),
      classSessionId: initialSession?.id ?? "",
      questionIds: [],
      classIds: initialSession ? [initialSession.classId] : [],
      studentIds: [],
    },
  });
  const lesson = Number(useWatch({ control, name: "lesson" }));
  const picked = useWatch({ control, name: "questionIds" });
  const lessonSessions = sessions.filter((s) => s.lesson === lesson);
  const forLesson = questions.filter((q) => q.lesson === lesson);

  async function onSubmit(values: FormValues) {
    setError(null);
    if (values.questionIds.length === 0) return setError(LMS.needQuestions);
    const targets: AssignmentTarget[] = [
      ...values.classIds.map((classId) => ({ kind: "class" as const, classId })),
      ...values.studentIds.map((studentId) => ({ kind: "student" as const, studentId })),
    ];
    if (targets.length === 0) return setError(LMS.needTargets);
    const dueAt = new Date(values.dueAt);
    if (!isFutureDate(dueAt)) return setError(LMS.dueInPast);

    const result = await createAssignment({
      title: values.title,
      lesson: Number(values.lesson),
      dueAt,
      classSessionId: values.classSessionId || null,
      questionIds: values.questionIds,
      targets,
    });
    if (!result.ok) return setError(LMS.errorGeneric);
    router.push(ROUTES.teacherAssignment(result.id));
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-1">
          <span className="font-bold">{LMS.assignmentTitle}</span>
          <input
            required
            className={inputClass}
            {...register("title", { required: true })}
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold">{LMS.importLesson}</span>
          <select
            className={inputClass}
            {...register("lesson", {
              valueAsNumber: true,
              onChange: () => {
                setValue("questionIds", []);
                setValue("classSessionId", "");
              },
            })}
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
          <span className="font-bold">{LMS.dueAt}</span>
          <input
            type="datetime-local"
            required
            className={inputClass}
            {...register("dueAt", { required: true })}
          />
        </label>
        <label className="space-y-1">
          <span className="font-bold">{PORTAL.linkSession}</span>
          <select
            className={inputClass}
            {...register("classSessionId", {
              onChange: (e: ChangeEvent<HTMLSelectElement>) => {
                const due = suggestedDue(sessions.find((s) => s.id === e.target.value));
                if (due) setValue("dueAt", due);
              },
            })}
          >
            <option value="">{PORTAL.noLink}</option>
            {lessonSessions.map((s) => (
              <option
                key={s.id}
                value={s.id}
              >
                {PORTAL.sessionOption(s.className, s.sessionNo, dayMonth(s.teachDate))}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="font-bold">{`${LMS.pickQuestions} · ${LMS.pickedCount(picked.length)}`}</legend>
        {forLesson.length === 0 ? (
          <p>{LMS.noQuestionsForLesson}</p>
        ) : (
          <>
            <button
              type="button"
              className="pill bg-surface text-sm"
              onClick={() => setValue("questionIds", forLesson.map((q) => q.id))}
            >
              {LMS.pickAll}
            </button>
            <ul className="max-h-[28rem] space-y-2 overflow-y-auto pr-2">
              {forLesson.map((q) => (
                <li key={q.id}>
                  <label className="choice flex items-start gap-3 font-normal">
                    <input
                      type="checkbox"
                      value={q.id}
                      className="mt-1 size-5"
                      {...register("questionIds")}
                    />
                    <span className="text-sm">
                      {`${LMS.sessionLabel(q.session)} · ${LMS.skills[q.skill]} · ${LMS.kinds[q.kind]}`}
                    </span>
                    <span
                      lang="ja"
                      className="whitespace-pre-line font-bold"
                    >
                      {q.prompt}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="font-bold">{LMS.targets}</legend>
        <div className="flex flex-wrap gap-3">
          {classes.map((c) => (
            <label
              key={c.id}
              className="choice flex items-center gap-2"
            >
              <input
                type="checkbox"
                value={c.id}
                className="size-5"
                {...register("classIds")}
              />
              {LMS.targetClass(c.name)}
            </label>
          ))}
        </div>
        {students.length > 0 && (
          <details>
            <summary className="cursor-pointer font-bold">{LMS.targetStudents}</summary>
            <div className="mt-2 flex flex-wrap gap-3">
              {students.map((s) => (
                <label
                  key={s.id}
                  className="choice flex items-center gap-2"
                >
                  <input
                    type="checkbox"
                    value={s.id}
                    className="size-5"
                    {...register("studentIds")}
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </details>
        )}
      </fieldset>

      <button
        type="submit"
        className="pill bg-primary text-lg"
        disabled={formState.isSubmitting}
      >
        {formState.isSubmitting ? LMS.creating : LMS.createAssignment}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
