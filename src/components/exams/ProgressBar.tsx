import { EXAM } from "@/constants/labels.vi";

/** Thin mint-on-pink progress bar. */
export function ProgressBar({ value, total }: { value: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-label={EXAM.progressLabel}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
      className="h-2.5 overflow-hidden rounded-full bg-[color:var(--petal)]"
    >
      <div
        className="h-full rounded-full bg-[color:var(--mint-dot)]"
        style={{ width: `${total ? (value / total) * 100 : 0}%` }}
      />
    </div>
  );
}
