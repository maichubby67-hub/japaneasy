import { ArrowLeft, ArrowRight } from "lucide-react";
import { DAYS_PER_WEEK } from "@/constants/app";
import { PORTAL } from "@/constants/labels.vi";
import { addDays, dayMonth } from "@/domain/calendar";
import type { IsoDate } from "@/domain/types";

interface Props {
  /** The week on screen, Monday first. */
  days: IsoDate[];
  today: IsoDate;
  onShowWeekOf: (day: IsoDate) => void;
}

/** "Week 21/12 – 27/12" with buttons to the week before, this week and the next. */
export function WeekHeading({ days, today, onShowWeekOf }: Props) {
  return (
    <>
      <h1 className="planner-title">
        {PORTAL.weekTitle}{" "}
        <span className="planner-range">
          {PORTAL.weekRange(dayMonth(days[0]), dayMonth(days[DAYS_PER_WEEK - 1]))}
        </span>
      </h1>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label={PORTAL.previousWeek}
          title={PORTAL.previousWeek}
          className="pill bg-surface px-2.5"
          onClick={() => onShowWeekOf(addDays(days[0], -DAYS_PER_WEEK))}
        >
          <ArrowLeft
            aria-hidden
            size={18}
          />
        </button>
        <button
          type="button"
          className="pill bg-surface"
          onClick={() => onShowWeekOf(today)}
        >
          {PORTAL.today}
        </button>
        <button
          type="button"
          aria-label={PORTAL.nextWeek}
          title={PORTAL.nextWeek}
          className="pill bg-surface px-2.5"
          onClick={() => onShowWeekOf(addDays(days[0], DAYS_PER_WEEK))}
        >
          <ArrowRight
            aria-hidden
            size={18}
          />
        </button>
      </div>
    </>
  );
}
