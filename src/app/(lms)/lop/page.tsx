"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PalettePicker } from "@/components/exams/PalettePicker";
import { Loading } from "@/components/lms/Loading";
import { ENTRY, EXAM } from "@/constants/labels.vi";
import { CLASS_ACCESS_ERRORS, type ClassNamesResponse } from "@/domain/class-access-api";
import { enterClass, loadClassNames, rememberedClassCode } from "@/lib/class-access";
import { useOptionalClassCodeParam } from "@/lib/use-id-param";
import { homeFor, viewerQuery } from "@/lib/viewer";

type Name = ClassNamesResponse["names"][number];

const REASONS: Record<string, string> = {
  [CLASS_ACCESS_ERRORS.unknownClass]: ENTRY.unknownClass,
  [CLASS_ACCESS_ERRORS.nameLocked]: ENTRY.nameLocked,
};

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-2xl bg-[color:var(--event-due)] px-4 py-3"
    >
      {children}
    </p>
  );
}

function NameGrid({ names, disabled, onPick }: { names: Name[]; disabled: boolean; onPick: (name: Name) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {names.map((n) => (
        <button
          key={n.id}
          type="button"
          disabled={disabled || n.locked}
          className="choice min-h-14 text-center break-words disabled:opacity-60"
          onClick={() => onPick(n)}
        >
          <span className="block font-bold">{n.name}</span>
          {(n.locked || n.inUse) && (
            <span className="block text-sm text-muted">{n.locked ? ENTRY.locked : ENTRY.inUse}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Class link: the student picks their name and is in, with no email or password. */
export default function ClassEntryPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const codeInLink = useOptionalClassCodeParam();
  const { data: viewer } = useQuery(viewerQuery);
  const { data: loaded } = useQuery({
    queryKey: ["class-names", codeInLink],
    queryFn: () => loadClassNames(codeInLink ?? ""),
    enabled: codeInLink !== null,
  });
  const [picked, setPicked] = useState<Name | null>(null);
  const [entering, setEntering] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const profile = viewer?.state === "ok" ? viewer.profile : null;
  const home = profile?.role === "student" ? homeFor(profile) : null;
  useEffect(() => {
    if (home) router.replace(home);
  }, [router, home]);

  async function enter(student: Name) {
    if (!codeInLink) return;
    setEntering(true);
    setProblem(null);
    const result = await enterClass(codeInLink, student.id);
    if (result.ok) {
      // Everything loaded before belongs to nobody or to the last name; the effect above moves on.
      await queryClient.resetQueries();
      return;
    }
    setEntering(false);
    setPicked(null);
    setProblem(REASONS[result.reason] ?? ENTRY.failed);
    void queryClient.invalidateQueries({ queryKey: ["class-names"] });
  }

  function content() {
    if (codeInLink === null) return <p role="alert">{ENTRY.unknownClass}</p>;
    if (!viewer || !loaded || home) return <Loading />;
    if (!loaded.ok) return <p role="alert">{REASONS[loaded.reason] ?? ENTRY.failed}</p>;
    const { className, names } = loaded.data;
    if (picked) {
      return (
        <div className="space-y-4 py-8 text-center">
          <h1 className="font-head text-fluid-h1">{ENTRY.confirmTitle(picked.name)}</h1>
          <p>{picked.inUse ? ENTRY.confirmInUse : ENTRY.confirmNote}</p>
          <div className="mx-auto flex max-w-sm flex-col gap-3">
            <button
              type="button"
              disabled={entering}
              className="pill min-h-13 justify-center bg-primary"
              onClick={() => void enter(picked)}
            >
              {entering ? ENTRY.entering : ENTRY.confirm}
            </button>
            <button
              type="button"
              disabled={entering}
              className="pill min-h-13 justify-center bg-surface"
              onClick={() => setPicked(null)}
            >
              {ENTRY.pickAgain}
            </button>
          </div>
        </div>
      );
    }
    const wasRemoved = viewer.state === "no_profile" && rememberedClassCode() === codeInLink;
    return (
      <>
        <p className="font-bold">{className}</p>
        <h1 className="font-head text-fluid-h1">{ENTRY.pickTitle}</h1>
        {profile && <Notice>{ENTRY.asTeacher}</Notice>}
        {!problem && wasRemoved && <Notice>{ENTRY.removed}</Notice>}
        {problem && <Notice>{problem}</Notice>}
        {names.length === 0 && <p>{ENTRY.noNames}</p>}
        <NameGrid
          names={names}
          disabled={profile !== null}
          onPick={setPicked}
        />
        <p className="text-sm text-muted">{ENTRY.notListed}</p>
      </>
    );
  }

  return (
    <>
      <header className="sticker top-band flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <span className="flex items-center gap-2 font-head text-xl font-bold">
          <GraduationCap aria-hidden />
          {EXAM.appName}
        </span>
        <PalettePicker />
      </header>
      <main className="panel mx-auto max-w-2xl space-y-4 p-5 md:p-7">{content()}</main>
    </>
  );
}
