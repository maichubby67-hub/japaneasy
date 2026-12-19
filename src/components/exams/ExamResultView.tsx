import { CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import { APP_LOCALE, EXAM_SCORE_DECIMALS, EXAM_SCORE_SCALE } from "@/constants/app";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { scoreOnScale, wrongAnswers, type Exam, type ExamResult } from "@/domain/exams";
import { Mascot } from "../Mascot";

interface Props {
  exam: Exam;
  result: ExamResult;
  onRetake: () => void;
}

/** Final score, right/wrong counts, and every wrong answer with the key. */
export function ExamResultView({ exam, result, onRetake }: Props) {
  const wrong = wrongAnswers(exam, result.answers);
  const perfect = wrong.length === 0;
  const scaled = new Intl.NumberFormat(APP_LOCALE, {
    maximumFractionDigits: EXAM_SCORE_DECIMALS,
  }).format(scoreOnScale(result.score, result.maxScore));

  return (
    <div className="space-y-5">
      <section className="sticker pop flex flex-wrap items-center gap-5 p-5">
        <Mascot
          pose={perfect ? "celebrate" : result.score > 0 ? "thumbsUp" : "comfort"}
          size={96}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold opacity-80">
            {EXAM.resultTitle} · {exam.title}
          </p>
          <p className="font-head text-fluid-h1 font-bold">
            {EXAM.finalScore}{" "}
            {EXAM.scoreOutOf(scaled, EXAM_SCORE_SCALE)}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="pill bg-good">
              <CheckCircle2
                aria-hidden
                size={18}
              />
              {EXAM.correctCount(result.score, result.maxScore)}
            </span>
            <span className={`pill ${perfect ? "bg-surface" : "bg-bad"}`}>
              <XCircle
                aria-hidden
                size={18}
              />
              {EXAM.wrongCount(wrong.length)}
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-head text-fluid-h2 font-bold">{EXAM.wrongTitle}</h2>
        {perfect ? (
          <p className="sticker bg-accent p-4 font-bold">{EXAM.allCorrect}</p>
        ) : (
          <ol className="space-y-3">
            {wrong.map((w) => (
              <li
                key={w.question.id}
                className="sticker space-y-2 p-4"
              >
                <p className="text-sm font-bold opacity-80">{EXAM.questionN(w.number)}</p>
                {w.question.passage && (
                  <p
                    lang="ja"
                    className="whitespace-pre-line rounded-2xl border-[3px] border-ink bg-bg p-3"
                  >
                    {w.question.passage}
                  </p>
                )}
                <p
                  lang="ja"
                  className="whitespace-pre-line text-xl font-bold"
                >
                  {w.question.prompt}
                </p>
                <p className="rounded-2xl border-[3px] border-ink bg-bad px-3 py-2">
                  <span className="font-bold">{EXAM.yourAnswer}</span>{" "}
                  <span lang="ja">{w.given ?? EXAM.blank}</span>
                </p>
                <p className="rounded-2xl border-[3px] border-ink bg-good px-3 py-2">
                  <span className="font-bold">{EXAM.correctAnswer}</span>{" "}
                  <span lang="ja">{w.correct}</span>
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="pill bg-primary"
          onClick={onRetake}
        >
          {EXAM.retake}
        </button>
        <Link
          href={ROUTES.exams}
          className="pill bg-surface"
        >
          {EXAM.backToList}
        </Link>
      </div>
    </div>
  );
}
