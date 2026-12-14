"use client";

import { BookOpenCheck, GraduationCap, Home, Layers, MonitorPlay, Presentation, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  THEMES,
  type ThemeName,
} from "@/constants/app";
import { L } from "@/constants/labels.vi";
import { HOMEWORKS } from "@/data/mock";
import type { GradeResult } from "@/domain/grading";
import { toIsoDate } from "@/domain/progress";
import type { Attempt } from "@/domain/types";
import { Flashcards } from "./Flashcards";
import { HomeworkView } from "./HomeworkView";
import { LiveQuizStudent } from "./LiveQuizStudent";
import { QuizConsole } from "./QuizConsole";
import { StudentHome } from "./StudentHome";
import { TeacherHome } from "./TeacherHome";

const STUDENT_VIEWS = ["home", "homework", "flashcards", "quiz"] as const;
const TEACHER_VIEWS = ["teacher", "console"] as const;
type View = (typeof STUDENT_VIEWS)[number] | (typeof TEACHER_VIEWS)[number];
const ALL_VIEWS: readonly View[] = [...STUDENT_VIEWS, ...TEACHER_VIEWS];

const NAV: Record<View, { label: string; Icon: typeof Home }> = {
  home: { label: L.nav.home, Icon: Home },
  homework: { label: L.nav.homework, Icon: BookOpenCheck },
  flashcards: { label: L.nav.flashcards, Icon: Layers },
  quiz: { label: L.nav.quiz, Icon: MonitorPlay },
  teacher: { label: L.nav.teacher, Icon: Users },
  console: { label: L.nav.console, Icon: Presentation },
};

function readHash(): View {
  const h = window.location.hash.slice(1) as View;
  return ALL_VIEWS.includes(h) ? h : "home";
}

function loadTheme(): ThemeName {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY) as ThemeName | null;
    return t && THEMES.includes(t) ? t : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export default function App() {
  const [view, setView] = useState<View>(readHash);
  const [theme, setTheme] = useState<ThemeName>(loadTheme);
  const [homeworkId, setHomeworkId] = useState(HOMEWORKS[0].id);
  const [submitted, setSubmitted] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const today = toIsoDate(new Date());

  useEffect(() => {
    const onHash = () => setView(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((v: View) => {
    window.location.hash = v;
    setView(v);
    window.scrollTo({ top: 0 });
  }, []);

  function pickTheme(t: ThemeName) {
    setTheme(t);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, t);
    } catch {
      /* storage unavailable: theme lasts for this visit only */
    }
  }

  function onSubmitted(id: string, r: GradeResult) {
    setSubmitted((prev) => new Set(prev).add(id));
    setAttempts((prev) => [
      ...prev.filter((a) => a.homeworkId !== id),
      { homeworkId: id, score: r.score, maxScore: r.maxScore },
    ]);
  }

  const isTeacher = (TEACHER_VIEWS as readonly View[]).includes(view);
  const navItems: readonly View[] = isTeacher ? TEACHER_VIEWS : STUDENT_VIEWS;

  return (
    <div
      data-theme={theme}
      className="stripes min-h-screen text-ink"
    >
      <header className="sticky top-0 z-20 border-b-[3px] border-ink bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-2 font-head text-2xl font-bold">
            <GraduationCap aria-hidden />
            {L.appName}
          </div>
          <span className="rounded-full border-2 border-ink bg-accent px-2 text-xs font-bold">
            {L.prototypeBadge}
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={L.roleSwitch}
              className="flex rounded-full border-[3px] border-ink p-0.5"
            >
              <button
                type="button"
                aria-pressed={!isTeacher}
                className={`rounded-full px-3 py-1 font-bold ${!isTeacher ? "bg-primary" : ""}`}
                onClick={() => go("home")}
              >
                {L.roleStudent}
              </button>
              <button
                type="button"
                aria-pressed={isTeacher}
                className={`rounded-full px-3 py-1 font-bold ${isTeacher ? "bg-primary" : ""}`}
                onClick={() => go("teacher")}
              >
                {L.roleTeacher}
              </button>
            </div>
            <div
              role="radiogroup"
              aria-label={L.themeLabel}
              className="flex gap-1"
            >
              {THEMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={theme === t}
                  title={L.themes[t]}
                  aria-label={L.themes[t]}
                  data-theme={t}
                  onClick={() => pickTheme(t)}
                  className={`h-9 w-9 rounded-full border-[3px] border-ink bg-primary ${theme === t ? "ring-[3px] ring-ink ring-offset-2" : ""}`}
                />
              ))}
            </div>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          {navItems.map((v) => {
            const { label, Icon } = NAV[v];
            return (
              <button
                key={v}
                type="button"
                aria-current={view === v ? "page" : undefined}
                className={`pill shrink-0 ${view === v ? "bg-primary" : "bg-surface"}`}
                onClick={() => go(v)}
              >
                <Icon
                  size={18}
                  aria-hidden
                />
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {view === "home" && (
          <StudentHome
            today={today}
            submitted={submitted}
            attempts={attempts}
            onOpenHomework={(id) => {
              setHomeworkId(id);
              go("homework");
            }}
          />
        )}
        {view === "homework" && (
          <HomeworkView
            key={homeworkId}
            homeworkId={homeworkId}
            onSubmitted={onSubmitted}
            onPick={setHomeworkId}
            onHome={() => go("home")}
          />
        )}
        {view === "flashcards" && <Flashcards />}
        {view === "quiz" && <LiveQuizStudent />}
        {view === "teacher" && <TeacherHome today={today} />}
        {view === "console" && <QuizConsole />}
      </main>
    </div>
  );
}
