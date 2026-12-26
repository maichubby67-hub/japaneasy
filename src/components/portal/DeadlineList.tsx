import { PORTAL } from "@/constants/labels.vi";
import { dayMonth, dayOf, weekOf } from "@/domain/calendar";
import { sharePercent } from "@/domain/progress";
import type { LevelDeadline } from "@/lib/teacher-calendar";
import { SubmittedBar } from "./ProgressPair";

function weekdayDate(dueAt: string) {
  const day = dayOf(dueAt);
  return PORTAL.weekdayDate(PORTAL.weekdaysShort[weekOf(day).indexOf(day)], dayMonth(day));
}

interface Props {
  nearest: LevelDeadline[];
  onOpen: (homeworkId: string) => void;
}

/** One line per level: the homework that is due next. */
export function DeadlineList({ nearest, onOpen }: Props) {
  return (
    <section className="planner-note planner-hand relative px-4 py-2.5 text-sm">
      <span
        aria-hidden
        className="planner-sticker sticker-cherry -right-2 -top-3 size-8"
      />
      <h2 className="pb-1 font-bold">{PORTAL.deadlines}</h2>
      {nearest.length === 0 && <p>{PORTAL.noDeadlines}</p>}
      {nearest.map(({ level, homework }) => (
        <button
          key={level}
          type="button"
          title={homework.title}
          className="planner-row grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3"
          onClick={() => onOpen(homework.id)}
        >
          <span>
            <strong>{level}</strong> {weekdayDate(homework.dueAt)}
          </span>
          <SubmittedBar
            percent={sharePercent(homework.submitted, homework.recipients) ?? 0}
            text={PORTAL.submittedOf(homework.submitted, homework.recipients)}
          />
        </button>
      ))}
    </section>
  );
}
