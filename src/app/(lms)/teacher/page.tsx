"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { AllStudentsPanel } from "@/components/portal/AllStudentsPanel";
import { DeadlineList } from "@/components/portal/DeadlineList";
import { GoogleCalendarStatus } from "@/components/portal/GoogleCalendarStatus";
import { HomeworkPanel } from "@/components/portal/HomeworkPanel";
import { MonthCalendar } from "@/components/portal/MonthCalendar";
import { SessionForm } from "@/components/portal/SessionForm";
import { SessionPanel } from "@/components/portal/SessionPanel";
import { WeekGrid, WeekLegend, type Selection } from "@/components/portal/WeekGrid";
import { DAYS_PER_WEEK } from "@/constants/app";
import { PORTAL } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { addDays, dayMonth, dayOf, weekOf } from "@/domain/calendar";
import type { IsoDate } from "@/domain/types";
import { loadWeek } from "@/lib/teacher-calendar";

/** The area below the calendar shows one selected item or the session form; without either, all students. */
type Panel = Selection | { kind: "form"; sessionId: string | null; day: IsoDate };

/** Teacher homepage: the teaching week, with the details of what is selected. */
export default function TeacherHomePage() {
  const queryClient = useQueryClient();
  const today = dayOf(new Date());
  const [anchor, setAnchor] = useState<IsoDate>(today);
  const [panel, setPanel] = useState<Panel | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // The panel sits below the calendar, off screen on phones: bring it into view when it changes.
  useEffect(() => {
    if (panel) panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [panel]);
  const days = weekOf(anchor);
  const { data: week } = useQuery({
    queryKey: ["calendar", "week", days[0], today],
    queryFn: () => loadWeek(days, today),
    placeholderData: keepPreviousData,
  });
  if (!week) return <Loading />;

  const homework = [
    ...week.homework,
    ...week.sessions.flatMap((s) => s.homework),
    ...week.nearest.map((n) => n.homework),
  ];
  const showAll = () => setPanel(null);

  function showWeekOf(day: IsoDate) {
    setAnchor(day);
    setPanel(null);
  }

  async function onSaved(id: string, day: IsoDate) {
    await queryClient.invalidateQueries({ queryKey: ["calendar"] });
    setAnchor(day);
    setPanel({ kind: "session", id });
  }

  function renderPanel(current: Panel, { classes, sessions }: NonNullable<typeof week>) {
    if (current.kind === "homework") {
      const item = homework.find((h) => h.id === current.id);
      return (
        item && (
          <HomeworkPanel
            key={item.id}
            homework={item}
            onShowAll={showAll}
          />
        )
      );
    }
    if (current.kind === "session") {
      const item = sessions.find((s) => s.id === current.id);
      return (
        item && (
          <SessionPanel
            key={item.id}
            session={item}
            onEdit={() => setPanel({ kind: "form", sessionId: item.id, day: item.teachDate })}
            onRemoved={() => {
              setPanel(null);
              void queryClient.invalidateQueries({ queryKey: ["calendar"] });
            }}
            onOpenHomework={(id) => setPanel({ kind: "homework", id })}
            onShowAll={showAll}
          />
        )
      );
    }
    if (classes.length === 0) {
      return (
        <section className="panel space-y-3 p-5">
          <p>{PORTAL.needClass}</p>
          <Link
            href={ROUTES.teacherClasses}
            className="pill bg-primary"
          >
            {PORTAL.toClasses}
          </Link>
        </section>
      );
    }
    return (
      <SessionForm
        key={current.sessionId ?? current.day}
        classes={classes}
        session={sessions.find((s) => s.id === current.sessionId) ?? null}
        day={current.day}
        onSaved={onSaved}
        onCancel={() => setPanel(current.sessionId ? { kind: "session", id: current.sessionId } : null)}
      />
    );
  }

  return (
    <>
      <section className="planner space-y-4 p-4 md:p-6">
        <span
          aria-hidden
          className="planner-sticker sticker-sakura -left-3 top-1 size-16"
        />
        <span
          aria-hidden
          className="planner-sticker sticker-mint left-11 top-0 size-9"
        />
        <div className="flex flex-wrap items-center gap-3 pl-16 md:pl-20">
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
              onClick={() => showWeekOf(addDays(anchor, -DAYS_PER_WEEK))}
            >
              <ArrowLeft
                aria-hidden
                size={18}
              />
            </button>
            <button
              type="button"
              className="pill bg-surface"
              onClick={() => showWeekOf(today)}
            >
              {PORTAL.today}
            </button>
            <button
              type="button"
              aria-label={PORTAL.nextWeek}
              title={PORTAL.nextWeek}
              className="pill bg-surface px-2.5"
              onClick={() => showWeekOf(addDays(anchor, DAYS_PER_WEEK))}
            >
              <ArrowRight
                aria-hidden
                size={18}
              />
            </button>
          </div>
          <button
            type="button"
            className="pill bg-surface text-sm xl:ml-auto"
            onClick={() => setPanel({ kind: "form", sessionId: null, day: days.includes(today) ? today : days[0] })}
          >
            <Plus
              aria-hidden
              size={16}
            />
            {PORTAL.addSession}
          </button>
        </div>
        <div className="grid gap-4 xl:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="grid content-start gap-4 md:grid-cols-2 xl:grid-cols-1">
            <MonthCalendar
              // A new month on screen follows the week; browsing months alone does not move the week.
              key={days[0]}
              days={days}
              today={today}
              onPickWeek={showWeekOf}
            />
            <DeadlineList
              nearest={week.nearest}
              onOpen={(id) => setPanel({ kind: "homework", id })}
            />
          </aside>
          <div className="flex min-w-0 flex-col gap-2">
            <WeekGrid
              days={days}
              today={today}
              week={week}
              selection={panel?.kind === "form" ? null : panel}
              onSelect={setPanel}
            />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <WeekLegend />
              <GoogleCalendarStatus />
            </div>
          </div>
        </div>
      </section>
      <div
        ref={panelRef}
        className="scroll-mt-24 scroll-mb-5"
      >
        {panel ? renderPanel(panel, week) : <AllStudentsPanel week={week} />}
      </div>
    </>
  );
}
