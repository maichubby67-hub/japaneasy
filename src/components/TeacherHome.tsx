import { CheckCircle2, Circle } from "lucide-react";
import { L } from "@/constants/labels.vi";
import { HOMEWORKS, ROSTER, SCHEDULE } from "@/data/mock";
import { courseProgressPercent } from "@/domain/progress";
import type { IsoDate } from "@/domain/types";
import { Ribbon } from "./Ribbon";

export function TeacherHome({ today }: { today: IsoDate }) {
  const lesson1Count = HOMEWORKS.filter((h) => h.lesson === 1).length;
  const percent = courseProgressPercent(SCHEDULE, today, "N5");

  return (
    <div className="space-y-8">
      <header className="sticker flex flex-wrap items-center justify-between gap-4 p-5">
        <h1 className="font-head text-3xl font-bold">{L.teacherTitle}</h1>
        <span className="rounded-full border-[3px] border-ink bg-primary px-4 py-1 font-bold">
          {L.progressTitle}: {percent}%
        </span>
      </header>

      <section>
        <Ribbon n={1}>{L.rosterTitle}</Ribbon>
        <div className="sticker overflow-x-auto p-2">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-[3px] border-ink">
                <th className="p-3">{L.colName}</th>
                <th className="p-3">{L.colLesson1}</th>
                <th className="p-3">{L.colAccuracy}</th>
              </tr>
            </thead>
            <tbody>
              {ROSTER.map((s) => {
                const done = s.lesson1Submitted >= lesson1Count;
                return (
                  <tr
                    key={s.name}
                    className="border-b border-ink/20 last:border-0"
                  >
                    <td className="p-3 font-bold">{s.name}</td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border-[3px] border-ink px-3 text-sm font-bold ${done ? "bg-good" : "bg-surface"}`}
                      >
                        {done ? (
                          <CheckCircle2 size={14} aria-hidden />
                        ) : (
                          <Circle size={14} aria-hidden />
                        )}
                        {s.lesson1Submitted}/{lesson1Count}
                      </span>
                    </td>
                    <td className="p-3 font-bold">
                      {s.accuracy === null ? "–" : `${s.accuracy}%`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <Ribbon n={2}>{L.scheduleTitle}</Ribbon>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCHEDULE.map((s) => {
            const held = s.date <= today;
            return (
              <li
                key={`${s.lesson}-${s.session}`}
                className={`sticker p-3 ${held ? "bg-stripe" : ""}`}
              >
                <div className="font-bold">
                  {L.lessonLabel(s.lesson)} · {L.sessionLabel(s.session)}
                </div>
                <div className="text-sm">{L.sessionKinds[s.session - 1]}</div>
                <div className="mt-1 text-sm font-bold">
                  {s.date} · {held ? L.scheduleDone : L.scheduleNext}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
