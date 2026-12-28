"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { inputClass } from "@/components/lms/fields";
import { Loading } from "@/components/lms/Loading";
import { PartPicker } from "@/components/portal/PartPicker";
import { LIVE, LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { LiveMode } from "@/domain/live-class";
import { dayOf } from "@/domain/calendar";
import { JLPT_LEVELS } from "@/domain/workbook";
import { createLiveSession, loadLiveSetup } from "@/lib/live-class";
import { LiveStage } from "./LiveStage";

const MODES: readonly LiveMode[] = ["self_paced", "guided"];

/** Pick the class and the exercises; the class of today and its lesson are picked already. */
export function LiveSetup() {
  const router = useRouter();
  const today = dayOf(new Date());
  const { data } = useQuery({
    queryKey: ["live", "setup", today],
    queryFn: () => loadLiveSetup(today),
    refetchOnMount: "always",
  });
  const [pickedClass, setPickedClass] = useState<string | null>(null);
  const [pickedLesson, setPickedLesson] = useState<number | null>(null);
  const [refs, setRefs] = useState<string[]>([]);
  const [mode, setMode] = useState<LiveMode>("self_paced");
  const create = useMutation({
    mutationFn: (args: Parameters<typeof createLiveSession>) => createLiveSession(...args),
    onSuccess: (id) => router.replace(ROUTES.teacherLiveSession(id)),
  });
  if (!data) return <Loading />;

  const cls =
    data.classes.find((c) => c.id === pickedClass) ??
    data.classes.find((c) => c.openId) ??
    data.classes.find((c) => c.today) ??
    data.classes[0];
  if (!cls) {
    return (
      <LiveStage
        title={LIVE.title}
        exitHref={ROUTES.teacher}
      >
        <p className="panel p-5">{LIVE.needClass}</p>
      </LiveStage>
    );
  }
  const level = JLPT_LEVELS.find((l) => l.level === cls.level);
  const lessons = [...new Set(data.parts.map((p) => p.lesson))]
    .filter((n) => level && n >= level.first && n <= level.last)
    .sort((a, b) => a - b);
  const wanted = pickedLesson ?? cls.today?.lesson;
  const lesson = wanted !== undefined && lessons.includes(wanted) ? wanted : lessons[0];
  const parts = data.parts.filter((p) => p.lesson === lesson);
  const questionCount = data.parts
    .flatMap((p) => p.exercises)
    .filter((e) => refs.includes(e.id))
    .reduce((sum, e) => sum + e.questions, 0);

  return (
    <LiveStage
      title={LIVE.title}
      exitHref={ROUTES.teacher}
    >
      <section className="panel mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
        <div className="flex flex-wrap items-end gap-3">
          {data.classes.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === cls.id}
              className="choice min-w-32 text-center font-head text-xl"
              onClick={() => {
                setPickedClass(c.id);
                setPickedLesson(null);
                setRefs([]);
              }}
            >
              {c.today
                ? LIVE.planned(c.level, c.today.lesson, c.today.sessionNo)
                : LIVE.className(c.level)}
            </button>
          ))}
          {!cls.openId && lessons.length > 0 && (
            <div className="w-32">
              <select
                aria-label={LMS.importLesson}
                className={inputClass}
                value={lesson}
                onChange={(e) => setPickedLesson(Number(e.target.value))}
              >
                {lessons.map((n) => (
                  <option
                    key={n}
                    value={n}
                  >
                    {LMS.lessonLabel(n)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        {cls.openId ? (
          <button
            type="button"
            className="pill bg-primary px-8 text-xl"
            onClick={() => cls.openId && router.replace(ROUTES.teacherLiveSession(cls.openId))}
          >
            <Play
              aria-hidden
              size={20}
            />
            {LIVE.resume(cls.level)}
          </button>
        ) : (
          <>
            {parts.length === 0 && <p>{LMS.noQuestionsForLesson}</p>}
            <div className="grid items-start gap-3 md:grid-cols-2">
              {parts.map((part) => (
                <PartPicker
                  key={part.id}
                  part={part}
                  picked={refs}
                  onChange={setRefs}
                />
              ))}
            </div>
            <div
              role="group"
              aria-label={LIVE.mode}
              className="flex flex-wrap gap-3"
            >
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={m === mode}
                  className="choice w-auto text-lg"
                  onClick={() => setMode(m)}
                >
                  {LIVE.modes[m]}
                </button>
              ))}
            </div>
            <div className="sticky bottom-0 flex flex-wrap items-center gap-3 bg-surface py-2">
              <button
                type="button"
                className="pill bg-primary px-8 text-xl"
                disabled={questionCount === 0 || create.isPending}
                onClick={() => create.mutate([cls.id, cls.today?.id ?? null, refs, mode])}
              >
                <Play
                  aria-hidden
                  size={20}
                />
                {create.isPending ? LIVE.opening : LIVE.openRoom[mode](questionCount)}
              </button>
              {create.isError && <span role="alert">{LIVE.actionFailed}</span>}
            </div>
          </>
        )}
      </section>
    </LiveStage>
  );
}
