import { PORTAL, SESSION_PROGRESS } from "@/constants/labels.vi";
import { dayMonth, weekOf } from "@/domain/calendar";
import { sharePercent } from "@/domain/progress";
import type { SessionProgress } from "@/lib/session-reports";
import { SubmittedBar } from "./ProgressPair";

interface Props {
  sessions: SessionProgress[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** Taught sessions, newest first, each with how many students finished its homework. */
export function SessionList({ sessions, selectedId, onSelect }: Props) {
  return (
    <ul className="space-y-2">
      {sessions.map((s) => {
        const finished = s.students.filter((x) => x.work.status === "submitted").length;
        const weekday = PORTAL.weekdaysShort[weekOf(s.teachDate).indexOf(s.teachDate)];
        return (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={s.id === selectedId}
              className="choice w-full px-3 py-2 text-left"
              onClick={() => onSelect(s.id)}
            >
              <span className="flex items-baseline justify-between gap-2">
                <strong>{SESSION_PROGRESS.sessionTitle(s.level, s.lesson, s.sessionNo)}</strong>
                <span className="shrink-0 text-sm text-muted">
                  {PORTAL.weekdayDate(weekday, dayMonth(s.teachDate))}
                </span>
              </span>
              {s.homework.length === 0 ? (
                <span className="text-sm text-muted">{SESSION_PROGRESS.noHomework}</span>
              ) : (
                <SubmittedBar
                  percent={sharePercent(finished, s.students.length) ?? 0}
                  text={SESSION_PROGRESS.finished(finished, s.students.length)}
                />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
