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
    <section className="planner-note planner-hand relative p-4 text-sm">
      <span
        aria-hidden
        className="planner-sticker sticker-cherry -right-2.5 -top-3.5 size-10"
      />
      <h2 className="pb-1.5 font-bold">{PORTAL.deadlines}</h2>
      {nearest.length === 0 && <p>{PORTAL.noDeadlines}</p>}
      {nearest.map(({ level, homework }) => (
        <button
          key={level}
          type="button"
          className="planner-row"
          onClick={() => onOpen(homework.id)}
        >
          <span className="flex items-baseline justify-between gap-2">
            <strong className="min-w-0 break-words">{PORTAL.levelTitle(level, homework.title)}</strong>
            <span className="shrink-0">{weekdayDate(homework.dueAt)}</span>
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
