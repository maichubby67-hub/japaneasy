"use client";

import { CalendarClock, CheckCircle2, Circle, Lock, Target, TrendingUp } from "lucide-react";
import { N5_LESSON_COUNT } from "@/constants/app";
import { L } from "@/constants/labels.vi";
import { HOMEWORKS, SCHEDULE, STUDENT_NAME } from "@/data/mock";
import {
  accuracyPercent,
  courseProgressPercent,
  isLessonCompleted,
  lessonsTaught,
  nextDeadline,
} from "@/domain/progress";
import type { Attempt, IsoDate } from "@/domain/types";
import { Mascot } from "./Mascot";
import { Ribbon } from "./Ribbon";

interface Props {
  today: IsoDate;
  submitted: ReadonlySet<string>;
  attempts: Attempt[];
  onOpenHomework: (id: string) => void;
}

const LESSONS_SHOWN = [1, 2, 3, 4];

export function StudentHome({ today, submitted, attempts, onOpenHomework }: Props) {
  const percent = courseProgressPercent(SCHEDULE, today, "N5");
  const taught = lessonsTaught(SCHEDULE, today, "N5");
  const deadline = nextDeadline(HOMEWORKS, today, submitted);
  const accuracy = accuracyPercent(attempts);

  return (
    <div className="space-y-8">
      <section className="sticker flex items-center gap-5 p-5">
        <Mascot
          pose="wave"
          size={104}
        />
        <div>
          <h1 className="font-head text-4xl font-bold leading-tight">
            {L.greeting(STUDENT_NAME)}
          </h1>
          <p className="text-lg">{L.greetingSub}</p>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="sticker p-5">
          <div className="flex items-center gap-2 font-bold">
            <TrendingUp aria-hidden />
            {L.progressTitle}
          </div>
          <div className="mt-2 font-head text-5xl font-bold">{percent}%</div>
          <div
            className="mt-3 h-5 overflow-hidden rounded-full border-[3px] border-ink bg-surface"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={L.progressTitle}
          >
            <div
              className="h-full bg-primary"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-sm">{L.progressDetail(taught.length, N5_LESSON_COUNT)}</p>
        </div>

        <div className="sticker p-5">
          <div className="flex items-center gap-2 font-bold">
            <CalendarClock aria-hidden />
            {L.deadlineTitle}
          </div>
          {deadline ? (
            <>
              <p className="mt-2 font-bold">{deadline.title}</p>
              <p className="mt-1 inline-block rounded-full border-[3px] border-ink bg-accent px-3 font-bold">
                {L.deadlineDue(deadline.dueDate)}
              </p>
              <div>
                <button
                  type="button"
                  className="pill mt-3 bg-primary"
                  onClick={() => onOpenHomework(deadline.id)}
                >
                  {L.openHomework}
                </button>
              </div>
            </>
          ) : (
            <p className="mt-2">{L.deadlineNone}</p>
          )}
        </div>

        <div className="sticker p-5">
          <div className="flex items-center gap-2 font-bold">
            <Target aria-hidden />
            {L.accuracyTitle}
          </div>
          <div className="mt-2 font-head text-5xl font-bold">
            {accuracy === null ? "–" : `${accuracy}%`}
          </div>
          {accuracy === null && <p className="mt-2 text-sm">{L.accuracyNone}</p>}
        </div>
      </section>

      <section>
        <Ribbon n={1}>{L.lessonsTitle}</Ribbon>
        <div className="grid gap-4 sm:grid-cols-2">
          {LESSONS_SHOWN.map((lesson) => {
            const sessions = SCHEDULE.filter((s) => s.lesson === lesson);
            const started = sessions.some((s) => s.date <= today);
            const hws = HOMEWORKS.filter((h) => h.lesson === lesson);
            const done = isLessonCompleted(lesson, HOMEWORKS, submitted);
            return (
              <div
                key={lesson}
                className={`sticker p-4 ${started ? "" : "opacity-60"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-head text-2xl font-bold">{L.lessonLabel(lesson)}</h3>
                  <span className="flex items-center gap-1 rounded-full border-[3px] border-ink px-3 text-sm font-bold">
                    {!started ? (
                      <>
                        <Lock size={14} aria-hidden />
                        {L.lessonLocked}
                      </>
                    ) : done ? (
                      <>
                        <CheckCircle2 size={14} aria-hidden />
                        {L.lessonDone}
                      </>
                    ) : (
                      <>
                        <Circle size={14} aria-hidden />
                        {L.lessonTodo}
                      </>
                    )}
                  </span>
                </div>
                <ul className="mt-2 text-sm">
                  {sessions.map((s) => (
                    <li key={s.session}>
                      {L.sessionLabel(s.session)} · {L.sessionKinds[s.session - 1]} · {s.date}
                    </li>
                  ))}
                </ul>
                {hws.length > 0 && started && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {hws.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        className={`pill text-sm ${submitted.has(h.id) ? "bg-good" : "bg-primary"}`}
                        onClick={() => onOpenHomework(h.id)}
                      >
                        {submitted.has(h.id) ? <CheckCircle2 size={16} aria-hidden /> : null}
                        {h.title.split(":")[0]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
