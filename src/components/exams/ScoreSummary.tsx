import { CheckCircle2, XCircle } from "lucide-react";
import { APP_LOCALE, EXAM_SCORE_DECIMALS, EXAM_SCORE_SCALE } from "@/constants/app";
import { EXAM } from "@/constants/labels.vi";
import { scoreOnScale } from "@/domain/exams";
import { Mascot } from "../Mascot";

interface Props {
  title: string;
  score: number;
  maxScore: number;
  /** Points of a perfect score: 10 for exams, 100 for workbook parts. */
  scale?: number;
  /** What one point is: a question (exams) or an answer box (workbooks). */
  unit?: "question" | "box";
}

/** Final score with right/wrong counts and a mascot reaction. */
export function ScoreSummary({
  title,
  score,
  maxScore,
  scale = EXAM_SCORE_SCALE,
  unit = "question",
}: Props) {
  const wrong = maxScore - score;
  const perfect = wrong === 0;
  const scaled = new Intl.NumberFormat(APP_LOCALE, {
    maximumFractionDigits: EXAM_SCORE_DECIMALS,
  }).format(scoreOnScale(score, maxScore, scale));

  return (
    <section className="sticker pop flex flex-wrap items-center gap-5 p-5">
      <Mascot
        pose={perfect ? "celebrate" : score > 0 ? "thumbsUp" : "comfort"}
        size={96}
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold opacity-80">
          {EXAM.resultTitle} · {title}
        </p>
        <p className="font-head text-fluid-h1 font-bold">
          {EXAM.finalScore} {EXAM.scoreOutOf(scaled, scale)}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="pill bg-good">
            <CheckCircle2
              aria-hidden
              size={18}
            />
            {unit === "box" ? EXAM.correctBoxes(score, maxScore) : EXAM.correctCount(score, maxScore)}
          </span>
          <span className={`pill ${perfect ? "bg-surface" : "bg-bad"}`}>
            <XCircle
              aria-hidden
              size={18}
            />
            {unit === "box" ? EXAM.wrongBoxes(wrong) : EXAM.wrongCount(wrong)}
          </span>
        </div>
      </div>
    </section>
  );
}
