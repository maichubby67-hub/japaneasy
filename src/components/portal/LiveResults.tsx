"use client";

import { useQuery } from "@tanstack/react-query";
import { SESSION_PROGRESS } from "@/constants/labels.vi";
import { sharePercent } from "@/domain/progress";
import { loadLiveResults } from "@/lib/live-results";
import { SubmittedBar } from "./ProgressPair";

/** What each student got right in the live class of a session; left out when there was none. */
export function LiveResults({ classSessionId }: { classSessionId: string }) {
  const { data } = useQuery({
    queryKey: ["session-progress", "live", classSessionId],
    queryFn: () => loadLiveResults(classSessionId),
  });
  if (!data || data.questions === 0) return null;
  return (
    <div className="rounded-2xl bg-stripe px-4 py-3">
      <h3 className="pb-1 font-bold">{SESSION_PROGRESS.live(data.questions)}</h3>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-x-8">
        {data.students.map((s) => (
          <li
            key={s.id}
            className="grid grid-cols-2 items-center gap-3 border-t border-[color:var(--line)] py-1.5"
          >
            <span className="min-w-0 break-words">{s.name}</span>
            <SubmittedBar
              percent={sharePercent(s.right, data.questions) ?? 0}
              text={SESSION_PROGRESS.finished(s.right, data.questions)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
