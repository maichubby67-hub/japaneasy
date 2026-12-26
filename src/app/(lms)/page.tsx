"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PaletteButton } from "@/components/exams/PaletteButton";
import { inputClass } from "@/components/lms/fields";
import { Loading } from "@/components/lms/Loading";
import { PIN_LENGTH, PIN_WAIT_MINUTES } from "@/constants/app";
import { ENTRY, EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { CLASS_ACCESS_ERRORS, type ClassNamesResponse } from "@/domain/class-access-api";
import { enterClass, loadClassNames, rememberedEntry } from "@/lib/class-access";
import { homeFor, viewerQuery } from "@/lib/viewer";

const PROBLEMS: Record<string, string> = {
  [CLASS_ACCESS_ERRORS.wrongPin]: ENTRY.wrongPin,
  [CLASS_ACCESS_ERRORS.tooManyTries]: ENTRY.tooManyTries(PIN_WAIT_MINUTES),
  [CLASS_ACCESS_ERRORS.nameLocked]: ENTRY.nameLocked,
};

function EntryForm({ classes, removed }: { classes: ClassNamesResponse["classes"]; removed: boolean }) {
  const queryClient = useQueryClient();
  const [last] = useState(rememberedEntry);
  const [level, setLevel] = useState(last?.level ?? classes[0]?.level);
  const [studentId, setStudentId] = useState(last?.studentId ?? "");
  const [pin, setPin] = useState("");
  const [entering, setEntering] = useState(false);
  const [problem, setProblem] = useState<string | null>(removed ? ENTRY.removed : null);

  const names = classes.find((c) => c.level === level)?.names ?? [];
  const student = names.find((n) => n.id === studentId && !n.locked);

  async function enter() {
    if (!student || !level) return;
    setEntering(true);
    setProblem(null);
    const result = await enterClass({ level, studentId: student.id }, pin);
    if (result.ok) {
      // Everything loaded before belongs to nobody or to the last name; the page then moves on.
      await queryClient.resetQueries();
      return;
    }
    setEntering(false);
    setPin("");
    setProblem(PROBLEMS[result.reason] ?? ENTRY.failed);
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void enter();
      }}
    >
      <h1 className="font-head text-fluid-h1">{ENTRY.pickTitle}</h1>
      <div
        role="group"
        aria-label={ENTRY.classLabel}
        className="grid grid-cols-2 gap-3"
      >
        {classes.map((c) => (
          <button
            key={c.level}
            type="button"
            aria-pressed={c.level === level}
            className="choice text-center text-xl font-bold"
            onClick={() => {
              setLevel(c.level);
              setStudentId("");
            }}
          >
            {c.level}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <label className="space-y-1">
          <span className="font-bold">{ENTRY.nameLabel}</span>
          <select
            required
            value={student?.id ?? ""}
            className={inputClass}
            onChange={(e) => setStudentId(e.target.value)}
          >
            <option
              value=""
              disabled
            >
              {names.length === 0 ? ENTRY.noNames : ""}
            </option>
            {names.map((n) => (
              <option
                key={n.id}
                value={n.id}
                disabled={n.locked}
              >
                {n.locked ? ENTRY.locked(n.name) : n.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="font-bold">{ENTRY.pinLabel}</span>
          <input
            required
            inputMode="numeric"
            autoComplete="off"
            pattern={`[0-9]{${PIN_LENGTH}}`}
            maxLength={PIN_LENGTH}
            value={pin}
            className={`${inputClass} tracking-[0.4em] tabular-nums`}
            onChange={(e) => setPin(e.target.value.replace(/\D/gu, ""))}
          />
        </label>
      </div>
      {problem && (
        <p
          role="alert"
          className="rounded-2xl bg-[color:var(--event-due)] px-4 py-3"
        >
          {problem}
        </p>
      )}
      <button
        type="submit"
        disabled={entering || !student || pin.length < PIN_LENGTH}
        className="pill min-h-13 w-full justify-center bg-primary"
      >
        {entering ? ENTRY.entering : ENTRY.enter}
      </button>
    </form>
  );
}

/** Front page: students pick their class and name and type their code; no email, no link. */
export default function EntryPage() {
  const router = useRouter();
  const { data: viewer } = useQuery(viewerQuery);
  const { data: loaded } = useQuery({ queryKey: ["class-names"], queryFn: loadClassNames });

  const home = viewer?.state === "ok" ? homeFor(viewer.profile) : null;
  useEffect(() => {
    if (home) router.replace(home);
  }, [router, home]);

  function content() {
    // The loading screen is a card of its own, so it stays outside the panel.
    if (!viewer || !loaded || home) return <Loading />;
    return (
      <div className="panel mx-auto max-w-xl p-5 md:p-7">
        {loaded.ok ? (
          <EntryForm
            classes={loaded.data.classes}
            removed={viewer.state === "no_profile"}
          />
        ) : (
          <p role="alert">{ENTRY.failed}</p>
        )}
      </div>
    );
  }

  return (
    <>
      <header className="sticker top-band flex items-center justify-between gap-3 px-4 py-3">
        <span className="flex items-center gap-2 font-head text-xl font-bold">
          <GraduationCap aria-hidden />
          {EXAM.appName}
        </span>
        <Link
          href={ROUTES.exams}
          className="pill bg-surface text-sm"
        >
          {ENTRY.exams}
        </Link>
      </header>
      <main>{content()}</main>
      <PaletteButton />
    </>
  );
}
