"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarRange, Plus, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { AllStudentsPanel } from "@/components/portal/AllStudentsPanel";
import { DeadlineList } from "@/components/portal/DeadlineList";
import { GoogleCalendarStatus } from "@/components/portal/GoogleCalendarStatus";
import { HomeworkPanel } from "@/components/portal/HomeworkPanel";
import { ReviewPanel } from "@/components/portal/ReviewPanel";
import { ScheduleForm } from "@/components/portal/ScheduleForm";
import { SessionForm } from "@/components/portal/SessionForm";
import { SessionPanel } from "@/components/portal/SessionPanel";
import { WeekGrid, WeekLegend, type Selection } from "@/components/portal/WeekGrid";
import { WeekPlanner } from "@/components/portal/WeekPlanner";
import { LIVE, PORTAL, SCHEDULE } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { dayOf, weekOf } from "@/domain/calendar";
import type { IsoDate } from "@/domain/types";
import { loadWeek } from "@/lib/teacher-calendar";

/** The area below the calendar shows one selected item, the session form or the timetable form; without either, all students. */
type Panel = Selection | { kind: "form"; sessionId: string | null; day: IsoDate } | { kind: "schedule" };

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

  async function onScheduleChanged(day: IsoDate) {
    await queryClient.invalidateQueries({ queryKey: ["calendar"] });
    showWeekOf(day);
  }

  function renderPanel(current: Panel, { classes, sessions, reviews }: NonNullable<typeof week>) {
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
    if (current.kind === "review") {
      const item = reviews.find((r) => r.id === current.id);
      return (
        item && (
          <ReviewPanel
            key={item.id}
            review={item}
            className={classes.find((c) => c.id === item.classId)?.name ?? ""}
            onMoved={onScheduleChanged}
            onRemoved={() => void onScheduleChanged(item.teachDate)}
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
    if (current.kind === "schedule") {
      return (
        <ScheduleForm
          classes={classes}
          today={today}
          onSaved={onScheduleChanged}
          onCancel={showAll}
        />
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
      <WeekPlanner
        days={days}
        today={today}
        onShowWeekOf={showWeekOf}
        actions={
          <>
            <Link
              href={ROUTES.teacherLive}
              className="pill bg-primary px-6 text-lg xl:ml-auto"
            >
              <Radio
                aria-hidden
                size={20}
              />
              {LIVE.start}
            </Link>
            <div className="flex gap-2">
              <button
                type="button"
                className="pill bg-surface text-sm"
                onClick={() => setPanel({ kind: "form", sessionId: null, day: days.includes(today) ? today : days[0] })}
              >
                <Plus
                  aria-hidden
                  size={16}
                />
                {PORTAL.addSession}
              </button>
              <button
                type="button"
                className="pill bg-surface text-sm"
                onClick={() => setPanel({ kind: "schedule" })}
              >
                <CalendarRange
                  aria-hidden
                  size={16}
                />
                {SCHEDULE.open}
              </button>
            </div>
          </>
        }
        aside={
          <DeadlineList
            nearest={week.nearest}
            onOpen={(id) => setPanel({ kind: "homework", id })}
          />
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <WeekLegend />
            <GoogleCalendarStatus />
          </div>
        }
      >
        <WeekGrid
          days={days}
          today={today}
          week={week}
          selection={panel?.kind === "form" || panel?.kind === "schedule" ? null : panel}
          onSelect={setPanel}
        />
      </WeekPlanner>
      <div
        ref={panelRef}
        className="scroll-mt-24 scroll-mb-5"
      >
        {panel ? renderPanel(panel, week) : <AllStudentsPanel week={week} />}
      </div>
    </>
  );
}
