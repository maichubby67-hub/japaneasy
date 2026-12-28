"use client";

import { FriendImage } from "@/components/lms/Friends";
import type { IsoDate } from "@/domain/types";
import { useShowsFriends } from "@/lib/palette-store";
import { MonthCalendar } from "./MonthCalendar";
import { WeekHeading } from "./WeekHeading";

interface Props {
  /** The week on screen, Monday first. */
  days: IsoDate[];
  today: IsoDate;
  onShowWeekOf: (day: IsoDate) => void;
  /** Buttons after the week heading. */
  actions?: React.ReactNode;
  /** Goes with the month calendar. */
  aside?: React.ReactNode;
  /** The line below the board. */
  footer: React.ReactNode;
  /** The week board. */
  children: React.ReactNode;
}

/** The weekly calendar sheet, the same for the teacher and the students. */
export function WeekPlanner({ days, today, onShowWeekOf, actions, aside, footer, children }: Props) {
  const showsFriends = useShowsFriends();
  return (
    <section className="planner space-y-4 p-4 md:p-6">
      {showsFriends && (
        <FriendImage
          name="bunny-babies"
          className="friend-sway absolute -left-2 -top-1 w-20 md:-left-4 md:-top-3 md:w-28"
        />
      )}
      <div className={`flex flex-wrap items-center gap-3 ${showsFriends ? "pl-16 md:pl-20" : ""}`}>
        <WeekHeading
          days={days}
          today={today}
          onShowWeekOf={onShowWeekOf}
        />
        {actions}
      </div>
      <div className="grid gap-4 min-[72rem]:grid-cols-[15rem_minmax(0,1fr)]">
        <aside
          className={`grid content-start gap-4 min-[72rem]:grid-cols-1 ${aside ? "md:grid-cols-2" : ""}`}
        >
          <MonthCalendar
            // A new month on screen follows the week; browsing months alone does not move the week.
            key={days[0]}
            days={days}
            today={today}
            onPickWeek={onShowWeekOf}
          />
          {aside}
        </aside>
        <div className="flex min-w-0 flex-col gap-2">
          {children}
          {footer}
        </div>
      </div>
    </section>
  );
}
