"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { MaterialLinks } from "@/components/portal/MaterialLinks";
import { LMS, PORTAL, STUDENT } from "@/constants/labels.vi";
import { dayMonth, dayOf } from "@/domain/calendar";
import { courseQuery, type Material } from "@/lib/student-course";
import { useProfile } from "@/lib/viewer";

const KINDS: readonly Material["kind"][] = ["slide", "document", "link"];

/** Slides, documents and links of the class, newest lesson first. */
export default function MaterialsPage() {
  const profile = useProfile();
  const [kind, setKind] = useState<Material["kind"] | null>(null);
  const { data: course } = useQuery(courseQuery(profile.class_id, dayOf(new Date())));
  if (course === undefined) return <Loading />;

  const sessions = (course?.sessions ?? [])
    .map((s) => ({ ...s, materials: s.materials.filter((m) => kind === null || m.kind === kind) }))
    .filter((s) => s.materials.length > 0);
  const lessons = [...new Set(sessions.map((s) => s.lesson))].sort((a, b) => b - a);

  return (
    <section className="sticker space-y-5 p-5 md:p-6">
      <div
        role="group"
        aria-label={STUDENT.materialFilter}
        className="flex flex-wrap gap-2"
      >
        {[null, ...KINDS].map((k) => (
          <button
            key={k ?? "all"}
            type="button"
            aria-pressed={k === kind}
            className="pill bg-surface text-sm aria-pressed:border-[color:var(--pick-line)] aria-pressed:bg-[color:var(--pick)]"
            onClick={() => setKind(k)}
          >
            {k ? PORTAL.materialKinds[k] : STUDENT.allMaterials}
          </button>
        ))}
      </div>
      {lessons.length === 0 && <p>{STUDENT.materialsEmpty}</p>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-4">
        {lessons.map((lesson) => (
          <article
            key={lesson}
            className="panel space-y-3 p-5"
          >
            <h2 className="font-head text-fluid-h2 font-bold">{LMS.lessonLabel(lesson)}</h2>
            {sessions
              .filter((s) => s.lesson === lesson)
              .map((s) => (
                <div key={s.id}>
                  <h3 className="text-sm font-semibold text-muted">
                    {STUDENT.sessionOn(s.sessionNo, dayMonth(s.teachDate))}
                  </h3>
                  <MaterialLinks materials={s.materials} />
                </div>
              ))}
          </article>
        ))}
      </div>
    </section>
  );
}
