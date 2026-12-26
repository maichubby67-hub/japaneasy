"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ribbon } from "@/components/Ribbon";
import { inputClass } from "@/components/lms/fields";
import { Loading } from "@/components/lms/Loading";
import { LMS } from "@/constants/labels.vi";
import { getSupabase } from "@/lib/supabase/client";
import { createClass, importWorkbooks, seedQuestionBank, setStudentClass } from "./actions";

async function loadClassesPage() {
  const supabase = getSupabase();
  const [{ data: classes }, { data: students }, { count }] = await Promise.all([
    supabase.from("classes").select("id, name, level").order("created_at").throwOnError(),
    supabase
      .from("profiles")
      .select("id, full_name, email, class_id")
      .eq("role", "student")
      .order("full_name")
      .throwOnError(),
    supabase.from("questions").select("id", { count: "exact", head: true }).throwOnError(),
  ]);
  return { classes, students, questionCount: count ?? 0 };
}

export default function ClassesPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["classes"], queryFn: loadClassesPage });
  if (!data) return <Loading />;
  const { classes, students, questionCount } = data;

  /** Run a write, then show the page with what is now in the database. */
  const withReload = (action: (formData: FormData) => Promise<void>) => async (formData: FormData) => {
    await action(formData);
    await queryClient.invalidateQueries();
  };

  return (
    <>
      <section className="sticker space-y-4 p-6">
        <Ribbon n={1}>{LMS.classesTitle}</Ribbon>
        <ul className="flex flex-wrap gap-2">
          {classes.map((c) => (
            <li
              key={c.id}
              className="rounded-full border-[3px] border-ink bg-accent px-4 py-1 font-bold"
            >
              {`${c.name} · ${c.level}`}
            </li>
          ))}
        </ul>
        <form
          action={withReload(createClass)}
          className="flex flex-wrap items-end gap-3"
        >
          <label className="space-y-1">
            <span className="font-bold">{LMS.className}</span>
            <input
              name="name"
              required
              className={inputClass}
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold">{LMS.classLevel}</span>
            <select
              name="level"
              className={inputClass}
            >
              <option value="N5">N5</option>
              <option value="N4">N4</option>
            </select>
          </label>
          <button
            type="submit"
            className="pill bg-primary"
          >
            {LMS.addClass}
          </button>
        </form>
      </section>

      <section className="sticker space-y-4 p-6">
        <Ribbon n={2}>{LMS.studentsTitle}</Ribbon>
        {students.length === 0 && <p>{LMS.noStudents}</p>}
        <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-left">
          <thead>
            <tr>
              <th className="py-2">{LMS.colName}</th>
              <th className="py-2">{LMS.colEmail}</th>
              <th className="py-2">{LMS.colClass}</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr
                key={s.id}
                className="border-t-2 border-ink"
              >
                <td className="py-2 font-bold">{s.full_name}</td>
                <td className="py-2">{s.email}</td>
                <td className="py-2">
                  <form
                    action={withReload(setStudentClass)}
                    className="flex gap-2"
                  >
                    <input
                      type="hidden"
                      name="studentId"
                      value={s.id}
                    />
                    <select
                      // React resets the form after saving but keeps a select's first default; remount it.
                      key={s.class_id}
                      name="classId"
                      defaultValue={s.class_id ?? ""}
                      aria-label={LMS.colClass}
                      className={inputClass}
                    >
                      <option value="">{LMS.noClass}</option>
                      {classes.map((c) => (
                        <option
                          key={c.id}
                          value={c.id}
                        >
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="pill bg-surface text-sm"
                    >
                      {LMS.save}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <section className="sticker space-y-3 p-6">
        <Ribbon n={3}>{LMS.seedTitle}</Ribbon>
        <p>{LMS.seedIntro(questionCount)}</p>
        <form action={withReload(seedQuestionBank)}>
          <button
            type="submit"
            className="pill bg-accent"
          >
            {LMS.seedButton}
          </button>
        </form>
        <form action={withReload(importWorkbooks)}>
          <button
            type="submit"
            className="pill bg-accent"
          >
            {LMS.importWorkbooksButton}
          </button>
        </form>
      </section>
    </>
  );
}
