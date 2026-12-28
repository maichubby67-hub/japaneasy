"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { inputClass } from "@/components/lms/fields";
import { Loading } from "@/components/lms/Loading";
import { LMS, PORTAL, SCHEDULE } from "@/constants/labels.vi";
import { lessonSummary } from "@/data/course-plan";
import { dayMonth, weekOf } from "@/domain/calendar";
import type { ClassLevel } from "@/domain/calendar-sync";
import { courseSteps, nextStepIndex, planSchedule, stepKey, type CourseStep } from "@/domain/course-schedule";
import type { IsoDate } from "@/domain/types";
import { loadStoredCourse, saveCourseSchedule, type StoredCourse } from "@/lib/course-schedule";
import type { CalendarClass } from "@/lib/teacher-calendar";

interface Props {
  classes: CalendarClass[];
  today: IsoDate;
  /** `day` is the first class day of the new timetable. */
  onSaved: (day: IsoDate) => void;
  onCancel: () => void;
}

const weekdayOf = (day: IsoDate) => weekOf(day).indexOf(day);

function stepTitle(step: CourseStep) {
  return step.kind === "session"
    ? SCHEDULE.session(step.lesson, step.sessionNo)
    : SCHEDULE.review(step.kind, step.firstLesson, step.lastLesson);
}

/** Pick the class days once; the lessons of the course fill them in order. */
export function ScheduleForm({ classes, ...rest }: Props) {
  const [classId, setClassId] = useState(classes[0].id);
  const { data: course } = useQuery({
    queryKey: ["calendar", "course", classId],
    queryFn: () => loadStoredCourse(classId),
  });

  return (
    <section className="panel space-y-4 p-5">
      <h2 className="font-head text-fluid-h2">{SCHEDULE.title}</h2>
      <div
        role="group"
        aria-label={PORTAL.class}
        className="flex flex-wrap gap-2"
      >
        {classes.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === classId}
            className={`pill ${c.id === classId ? "bg-[color:var(--pick)]" : "bg-surface"}`}
            onClick={() => setClassId(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>
      {course ? (
        <Planner
          key={classId}
          classId={classId}
          level={classes.find((c) => c.id === classId)?.level === "N4" ? "N4" : "N5"}
          course={course}
          {...rest}
        />
      ) : (
        <Loading compact />
      )}
    </section>
  );
}

function Planner({
  classId,
  level,
  course,
  today,
  onSaved,
  onCancel,
}: { classId: string; level: ClassLevel; course: StoredCourse } & Omit<Props, "classes">) {
  const steps = courseSteps(level);
  const next = nextStepIndex(steps, course.steps);
  const [start, setStart] = useState(Math.min(next, steps.length - 1));
  const [from, setFrom] = useState<IsoDate>(today);
  // The days the class already meets on are the likely ones.
  const [weekdays, setWeekdays] = useState<ReadonlySet<number>>(
    () => new Set(course.steps.filter((s) => s.day >= today).map((s) => weekdayOf(s.day))),
  );
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");

  const plan =
    from >= today ? planSchedule({ steps: steps.slice(start), weekdays, from, today, stored: course.steps }) : [];
  const changes = plan.filter((p) => p.change !== "keep");
  const moved = plan.filter((p) => p.change === "move").length;

  function toggle(weekday: number) {
    const changed = new Set(weekdays);
    if (!changed.delete(weekday)) changed.add(weekday);
    setWeekdays(changed);
  }

  async function save() {
    setState("saving");
    if (await saveCourseSchedule(classId, plan, course.contents)) onSaved(plan[0].day);
    else setState("failed");
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="font-bold">{SCHEDULE.startWith}</span>
          <select
            value={start}
            className={inputClass}
            onChange={(e) => setStart(Number(e.target.value))}
          >
            {steps.map((step, i) => (
              <option
                key={stepKey(step)}
                value={i}
              >
                {stepTitle(step)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="font-bold">{SCHEDULE.from}</span>
          <input
            type="date"
            required
            min={today}
            value={from}
            className={inputClass}
            // An emptied date field keeps the last date.
            onChange={(e) => e.target.value && setFrom(e.target.value)}
          />
        </label>
      </div>
      <div
        role="group"
        aria-label={SCHEDULE.weekdays}
        className="space-y-1"
      >
        <span className="font-bold">{SCHEDULE.weekdays}</span>
        <div className="flex flex-wrap gap-2">
          {PORTAL.weekdaysShort.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={weekdays.has(i)}
              title={PORTAL.weekdays[i]}
              className={`pill min-w-14 justify-center ${weekdays.has(i) ? "bg-[color:var(--pick)]" : "bg-surface"}`}
              onClick={() => toggle(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {plan.length > 0 && (
        <div className="space-y-2">
          <p
            aria-live="polite"
            className="font-bold"
          >
            {SCHEDULE.total(plan.length, plan[0].day, plan[plan.length - 1].day)}
            {moved > 0 && ` · ${SCHEDULE.moved(moved)}`}
          </p>
          <ol className="max-h-80 overflow-y-auto rounded-2xl border-[1.5px] border-[color:var(--line)] px-4 py-1">
            {plan.map(({ step, day, change }) => (
              <li
                key={stepKey(step)}
                className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 border-b border-[color:var(--line)] py-1.5 last:border-0"
              >
                <span className="text-muted">
                  {PORTAL.weekdayDate(PORTAL.weekdaysShort[weekdayOf(day)], dayMonth(day))}
                </span>
                <span>
                  <strong>{stepTitle(step)}</strong>
                  {step.kind === "session" && ` · ${lessonSummary(step.lesson)}`}
                  {change === "move" && <span className="text-muted">{` (${SCHEDULE.moves})`}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {state === "failed" && <p role="alert">{LMS.errorGeneric}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="pill bg-primary"
          disabled={changes.length === 0 || state === "saving"}
          onClick={() => void save()}
        >
          {state === "saving" ? LMS.saving : SCHEDULE.save}
        </button>
        <button
          type="button"
          className="pill bg-surface"
          onClick={onCancel}
        >
          {LMS.cancel}
        </button>
      </div>
    </>
  );
}
