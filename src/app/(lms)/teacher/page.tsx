"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { HomeworkPanel } from "@/components/portal/HomeworkPanel";
import { SessionForm } from "@/components/portal/SessionForm";
import { SessionPanel } from "@/components/portal/SessionPanel";
import { WeekGrid, WeekLegend, type Selection } from "@/components/portal/WeekGrid";
import { DAYS_PER_WEEK } from "@/constants/app";
import { PORTAL } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { addDays, dayMonth, dayOf, weekOf } from "@/domain/calendar";
import type { IsoDate } from "@/domain/types";
import { loadWeek } from "@/lib/teacher-calendar";

/** The area below the calendar shows either one selected item or the session form. */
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
    queryKey: ["calendar", "week", days[0]],
    queryFn: () => loadWeek(days),
    placeholderData: keepPreviousData,
  });
  if (!week) return <Loading />;

  const isEmpty = week.sessions.length === 0 && week.homework.length === 0;
  const homework = [...week.homework, ...week.sessions.flatMap((s) => s.homework)];

  function showWeekOf(day: IsoDate) {
    setAnchor(day);
    setPanel(null);
  }
  const addSession = (day: IsoDate) => setPanel({ kind: "form", sessionId: null, day });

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
      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-head text-fluid-h1">
              {PORTAL.weekTitle(dayMonth(days[0]), dayMonth(days[DAYS_PER_WEEK - 1]))}
            </h1>
            <p className="text-sm text-muted">{isEmpty ? PORTAL.emptyWeek : PORTAL.weekHint}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-label={PORTAL.previousWeek}
              className="pill bg-surface"
              onClick={() => showWeekOf(addDays(anchor, -DAYS_PER_WEEK))}
            >
              <ChevronLeft
                aria-hidden
                size={18}
              />
              <span className="hidden sm:inline">{PORTAL.previousWeek}</span>
            </button>
            <button
              type="button"
              className={`pill ${days.includes(today) ? "bg-accent" : "bg-surface"}`}
              onClick={() => showWeekOf(today)}
            >
              {PORTAL.thisWeek}
            </button>
            <button
              type="button"
              aria-label={PORTAL.nextWeek}
              className="pill bg-surface"
              onClick={() => showWeekOf(addDays(anchor, DAYS_PER_WEEK))}
            >
              <span className="hidden sm:inline">{PORTAL.nextWeek}</span>
              <ChevronRight
                aria-hidden
                size={18}
              />
            </button>
            <button
              type="button"
              className="pill bg-primary"
              onClick={() => addSession(days.includes(today) ? today : days[0])}
            >
              <Plus
                aria-hidden
                size={18}
              />
              {PORTAL.addSession}
            </button>
          </div>
        </div>
        <WeekLegend />
        <WeekGrid
          days={days}
          today={today}
          week={week}
          selection={panel?.kind === "form" ? null : panel}
          onSelect={setPanel}
          onAdd={addSession}
        />
      </section>
      <div
        ref={panelRef}
        className="scroll-mt-24 scroll-mb-5"
      >
        {panel && renderPanel(panel, week)}
      </div>
    </>
  );
}
