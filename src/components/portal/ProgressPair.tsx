import { PORTAL } from "@/constants/labels.vi";
import { completionPercent, sharePercent, workAccuracyPercent, type WorkProgress } from "@/domain/progress";

export const percentOrNA = (value: number | null) => (value === null ? PORTAL.notAvailable : PORTAL.percent(value));

/** One bar per student: gray = answered, green on top = correct, both out of all assigned questions. */
export function ProgressPair({ work }: { work: WorkProgress }) {
  const answered = completionPercent(work);
  const correct = sharePercent(work.correct ?? 0, work.total) ?? 0;
  return (
    <div
      role="img"
      aria-label={PORTAL.barLabel(answered, percentOrNA(workAccuracyPercent(work)))}
      className="relative h-3 min-w-24 overflow-hidden rounded-md bg-stripe"
    >
      <div
        className="absolute inset-y-0 left-0 bg-[color:var(--bar-answered)]"
        style={{ width: `${answered}%` }}
      />
      <div
        className="absolute inset-y-0 left-0 bg-[color:var(--bar-correct)]"
        style={{ width: `${correct}%` }}
      />
    </div>
  );
}

const LEGEND = [
  { color: "bg-[color:var(--bar-answered)]", label: PORTAL.barAnswered },
  { color: "bg-[color:var(--bar-correct)]", label: PORTAL.barCorrect },
];

export function ProgressPairLegend() {
  return (
    <div className="flex gap-4 text-sm text-muted">
      {LEGEND.map((l) => (
        <span
          key={l.label}
          className="flex items-center gap-1.5"
        >
          <span
            aria-hidden
            className={`h-2.5 w-5 rounded ${l.color}`}
          />
          {l.label}
        </span>
      ))}
    </div>
  );
}
