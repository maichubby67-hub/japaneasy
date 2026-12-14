import { LMS } from "@/constants/labels.vi";

export function LoadProblem({ reason }: { reason: string }) {
  return (
    <section
      role="alert"
      className="sticker space-y-2 p-6"
    >
      <h1 className="font-head text-2xl font-bold">{LMS.loadProblemTitle}</h1>
      <p>{LMS.loadProblemBody}</p>
      <p className="break-words rounded-2xl border-[3px] border-ink bg-bad p-3 font-mono text-sm">{reason}</p>
    </section>
  );
}
