"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { JaText } from "@/components/exams/JaText";
import { Loading } from "@/components/lms/Loading";
import { SESSION_PROGRESS } from "@/constants/labels.vi";
import { formatDateTime } from "@/lib/format";
import { loadStudentAnswers } from "@/lib/session-reports";

const BOX_SEPARATOR = " / ";

/** What one student answered in a session, with the key beside every wrong answer. */
export function StudentAnswers({ studentId, homeworkIds }: { studentId: string; homeworkIds: string[] }) {
  const [showAll, setShowAll] = useState(false);
  const { data } = useQuery({
    queryKey: ["session-progress", "answers", studentId, homeworkIds],
    queryFn: () => loadStudentAnswers(studentId, homeworkIds),
  });
  if (!data) return <Loading compact />;

  const wrong = data.filter((r) => !r.isRight);
  const tabs = [
    { all: false, label: SESSION_PROGRESS.onlyWrong(wrong.length) },
    { all: true, label: SESSION_PROGRESS.allAnswers(data.length) },
  ];
  return (
    <div className="space-y-2 rounded-2xl bg-stripe p-3">
      <div className="flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={showAll === t.all}
            className="choice bg-surface px-3 py-1 text-sm"
            onClick={() => setShowAll(t.all)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ul className="grid gap-2 xl:grid-cols-2">
        {(showAll ? data : wrong).map((r) => (
          <li
            key={r.id}
            className="flex gap-2 rounded-xl bg-surface px-3 py-2"
          >
            {r.isRight ? (
              <Check
                aria-hidden
                size={18}
                className="mt-1 shrink-0"
              />
            ) : (
              <X
                aria-hidden
                size={18}
                className="mt-1 shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <JaText text={r.label} />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className={`rounded-lg px-2 ${r.isRight ? "bg-good" : "bg-bad"}`}>
                  <JaText text={r.given.join(BOX_SEPARATOR)} />
                </span>
                {!r.isRight && (
                  <span>
                    {SESSION_PROGRESS.key}{" "}
                    <JaText
                      text={r.key.join(BOX_SEPARATOR)}
                      className="font-bold"
                    />
                  </span>
                )}
                <span className="ml-auto text-sm text-muted">{formatDateTime(r.submittedAt)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
