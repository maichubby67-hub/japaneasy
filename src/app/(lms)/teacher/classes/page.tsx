"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { inputClass } from "@/components/lms/fields";
import { Loading } from "@/components/lms/Loading";
import { LMS, ROSTER } from "@/constants/labels.vi";
import { visibleEmail } from "@/domain/class-access";
import { JLPT_LEVELS, mainClasses } from "@/domain/workbook";
import { getSupabase } from "@/lib/supabase/client";
import { createClass, seedQuestionBank, setStudentClass } from "./actions";
import { ClassRoster, type RosterStudent } from "./ClassRoster";

async function loadClassesPage() {
  const supabase = getSupabase();
  const [{ data: allClasses }, { data: students }, { data: enrollments }, { data: devices }, { data: pins }, { count }] = await Promise.all([
    supabase.from("classes").select("id, level").order("created_at").throwOnError(),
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
    supabase.from("student_pins").select("student_id, pin").throwOnError(),
    supabase.from("questions").select("id", { count: "exact", head: true }).throwOnError(),
  ]);
  const classes = mainClasses(allClasses);
  const shownIds = new Set(classes.map((c) => c.id));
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
            pin: pins.find((p) => p.student_id === s.id)?.pin ?? null,
            locked: enrollment.locked_at !== null,
            devices: own.map((d) => d.label || ROSTER.unknownDevice),
            lastSeen: own[0]?.last_seen_at ?? null,
          },
        ];
      }),
    })),
    unassigned: students.filter((s) => s.class_id === null || !shownIds.has(s.class_id)),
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
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {JLPT_LEVELS.map(({ level }) => {
          const cls = classes.find((c) => c.level === level);
          return cls ? (
            <ClassRoster
              key={level}
              cls={cls}
              onChanged={() => void queryClient.invalidateQueries()}
            />
          ) : (
            <form
              key={level}
              action={withReload(createClass)}
              className="panel p-5"
            >
              <input
                type="hidden"
                name="level"
                value={level}
              />
              <button
                type="submit"
                className="pill bg-primary"
              >
                {ROSTER.createClass(level)}
              </button>
            </form>
          );
        })}
      </div>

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
                        {LMS.classOf(c.level)}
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

      <section className="panel flex flex-wrap items-center justify-between gap-3 p-5">
        <h2 className="font-bold">{LMS.seedIntro(questionCount)}</h2>
        <form action={withReload(seedQuestionBank)}>
          <button
            type="submit"
            className="pill bg-surface text-sm"
          >
            {LMS.seedButton}
          </button>
        </form>
      </section>
    </>
  );
}
