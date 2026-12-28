"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { FlashcardStudents } from "@/components/flashcards/FlashcardStudents";
import { Loading } from "@/components/lms/Loading";
import { SessionList } from "@/components/portal/SessionList";
import { SessionResults } from "@/components/portal/SessionResults";
import { FLASHCARD, SESSION_PROGRESS } from "@/constants/labels.vi";
import { dayOf } from "@/domain/calendar";
import { JLPT_LEVELS, type JlptLevel } from "@/domain/workbook";
import { loadSessionProgress } from "@/lib/session-reports";

const FILTERS: { level: JlptLevel["level"] | null; label: string }[] = [
  { level: null, label: SESSION_PROGRESS.allLevels },
  ...JLPT_LEVELS.map(({ level }) => ({ level, label: level })),
];

type View = keyof typeof FLASHCARD.view;
const VIEWS: readonly View[] = ["sessions", "flashcards"];

export default function TeacherProgressPage() {
  const [view, setView] = useState<View>("sessions");
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            className="choice bg-surface px-4 py-1.5"
            onClick={() => setView(v)}
          >
            {FLASHCARD.view[v]}
          </button>
        ))}
      </div>
      {view === "sessions" ? <SessionsProgress /> : <FlashcardStudents />}
    </div>
  );
}

/** Results by teaching session: the taught sessions beside the results of the chosen one. */
function SessionsProgress() {
  const today = dayOf(new Date());
  const [level, setLevel] = useState<JlptLevel["level"] | null>(null);
  const [pages, setPages] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  // On phones the results sit below the list: bring them into view when chosen.
  useEffect(() => {
    if (selectedId) resultsRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);
  const { data } = useQuery({
    queryKey: ["session-progress", level, today, pages],
    queryFn: () => loadSessionProgress(level, today, pages),
    placeholderData: keepPreviousData,
  });
  if (!data) return <Loading />;

  const { sessions, hasMore } = data;
  const selected = sessions.find((s) => s.id === selectedId) ?? sessions[0];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <section
        aria-label={SESSION_PROGRESS.list}
        className="panel space-y-3 p-4"
      >
        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={level === f.level}
              className="choice flex-1 px-3 py-1.5 text-center"
              onClick={() => {
                setLevel(f.level);
                setPages(1);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        {sessions.length === 0 && <p>{SESSION_PROGRESS.empty}</p>}
        <SessionList
          sessions={sessions}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
        />
        {hasMore && (
          <button
            type="button"
            className="pill w-full justify-center bg-surface text-sm"
            onClick={() => setPages((n) => n + 1)}
          >
            {SESSION_PROGRESS.more}
          </button>
        )}
      </section>
      {selected && (
        <div
          ref={resultsRef}
          className="min-w-0 scroll-mt-24"
        >
          <SessionResults
            key={selected.id}
            session={selected}
          />
        </div>
      )}
    </div>
  );
}
