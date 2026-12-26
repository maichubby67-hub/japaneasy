"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ribbon } from "@/components/Ribbon";
import { inputClass } from "@/components/lms/fields";
import { Loading } from "@/components/lms/Loading";
import { LMS, ROSTER } from "@/constants/labels.vi";
import { visibleEmail } from "@/domain/class-access";
import { getSupabase } from "@/lib/supabase/client";
import { createClass, seedQuestionBank, setStudentClass } from "./actions";
import { ClassRoster, type RosterStudent } from "./ClassRoster";

async function loadClassesPage() {
  const supabase = getSupabase();
  const [{ data: classes }, { data: students }, { data: enrollments }, { data: devices }, { count }] = await Promise.all([
    supabase.from("classes").select("id, name, level, join_code").order("created_at").throwOnError(),
    supabase
      .from("profiles")
      .select("id, full_name, email, class_id")
      .eq("role", "student")
      .order("full_name")
      .throwOnError(),
    supabase.from("class_enrollments").select("class_id, student_id, locked_at").is("left_at", null).throwOnError(),
    supabase
      .from("student_devices")
      .select("class_id, student_id, label, last_seen_at")
      .is("revoked_at", null)
      .order("last_seen_at", { ascending: false })
      .throwOnError(),
    supabase.from("questions").select("id", { count: "exact", head: true }).throwOnError(),
  ]);
  return {
    classes: classes.map((c) => ({
      ...c,
      students: students.flatMap((s): RosterStudent[] => {
        const enrollment = enrollments.find((e) => e.class_id === c.id && e.student_id === s.id);
        if (!enrollment) return [];
        const own = devices.filter((d) => d.class_id === c.id && d.student_id === s.id);
        return [
          {
            id: s.id,
            name: s.full_name || s.email,
            locked: enrollment.locked_at !== null,
            devices: own.map((d) => d.label || ROSTER.unknownDevice),
            lastSeen: own[0]?.last_seen_at ?? null,
          },
        ];
      }),
    })),
    unassigned: students.filter((s) => s.class_id === null),
    questionCount: count ?? 0,
  };
}

export default function ClassesPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["classes"], queryFn: loadClassesPage });
  if (!data) return <Loading />;
  const { classes, unassigned, questionCount } = data;

  /** Run a write, then show the page with what is now in the database. */
  const withReload = (action: (formData: FormData) => Promise<void>) => async (formData: FormData) => {
    await action(formData);
    await queryClient.invalidateQueries();
  };

  return (
    <>
      <section className="sticker space-y-4 p-6">
        <Ribbon n={1}>{LMS.classesTitle}</Ribbon>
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

      {classes.map((c) => (
        <ClassRoster
          key={c.id}
          cls={c}
          onChanged={() => void queryClient.invalidateQueries()}
        />
      ))}

      {unassigned.length > 0 && (
        <section className="panel space-y-3 p-5">
          <h2 className="font-head text-fluid-h2">{ROSTER.unassigned}</h2>
          <ul>
            {unassigned.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center gap-3 border-t border-[color:var(--line)] py-2"
              >
                <span className="min-w-0 flex-1">
                  <strong>{s.full_name || s.email}</strong>{" "}
                  <span className="text-sm text-muted">{visibleEmail(s.email)}</span>
                </span>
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
                    name="classId"
                    aria-label={LMS.colClass}
                    className={inputClass}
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
                  <button
                    type="submit"
                    className="pill bg-surface text-sm"
                  >
                    {LMS.save}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="sticker space-y-3 p-6">
        <Ribbon n={2}>{LMS.seedTitle}</Ribbon>
        <p>{LMS.seedIntro(questionCount)}</p>
        <form action={withReload(seedQuestionBank)}>
          <button
            type="submit"
            className="pill bg-accent"
          >
            {LMS.seedButton}
          </button>
        </form>
      </section>
    </>
  );
}
