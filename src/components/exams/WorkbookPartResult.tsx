import Link from "next/link";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { ExamResult } from "@/domain/exams";
import {
  reviewPart,
  type Workbook,
  type WorkbookPart,
  type WorkbookReviewItem,
} from "@/domain/workbook";
import { JaText } from "./JaText";
import { ScoreSummary } from "./ScoreSummary";

interface Props {
  workbook: Workbook;
  part: WorkbookPart;
  result: ExamResult;
  onRetake: () => void;
}

function ReviewCard({ item, keyLabel }: { item: WorkbookReviewItem; keyLabel: string }) {
  const { question } = item;
  return (
    <li className="sticker space-y-2 p-4">
      <p className="text-sm font-bold opacity-80">{EXAM.questionN(item.number)}</p>
      <p className="whitespace-pre-line text-xl leading-loose font-bold">
        <JaText text={question.prompt} />
      </p>
      <p className="rounded-2xl border-[3px] border-ink bg-bad px-3 py-2">
        <span className="font-bold">{EXAM.yourAnswer}</span>{" "}
        <span lang="ja">{item.given ?? EXAM.blank}</span>
      </p>
      <p className="rounded-2xl border-[3px] border-ink bg-good px-3 py-2">
        <span className="font-bold">{keyLabel}</span> <JaText text={item.key} />
      </p>
      {question.kind === "text" && question.reply && (
        <p>
          <span className="font-bold">{EXAM.sampleReply}</span> <JaText text={question.reply} />
        </p>
      )}
      {question.note && (
        <p>
          <span className="font-bold">{EXAM.explanation}</span> {question.note}
        </p>
      )}
    </li>
  );
}

/** Part score, every wrong answer with the key, and open questions to self-check. */
export function WorkbookPartResult({ workbook, part, result, onRetake }: Props) {
  const { wrong, open } = reviewPart(part, result.answers);

  return (
    <div className="space-y-5">
      <ScoreSummary
        title={`${workbook.title} · ${part.title}`}
        score={result.score}
        maxScore={result.maxScore}
      />
      {open.length > 0 && <p className="font-bold">{EXAM.scoredNote}</p>}

      <section className="space-y-3">
        <h2 className="font-head text-fluid-h2 font-bold">{EXAM.wrongTitle}</h2>
        {wrong.length === 0 ? (
          <p className="sticker bg-accent p-4 font-bold">{EXAM.allCorrect}</p>
        ) : (
          <ol className="space-y-3">
            {wrong.map((item) => (
              <ReviewCard
                key={item.question.id}
                item={item}
                keyLabel={EXAM.correctAnswer}
              />
            ))}
          </ol>
        )}
      </section>

      {open.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-head text-fluid-h2 font-bold">{EXAM.openTitle}</h2>
          <ol className="space-y-3">
            {open.map((item) => (
              <ReviewCard
                key={item.question.id}
                item={item}
                keyLabel={EXAM.modelAnswer}
              />
            ))}
          </ol>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="pill bg-primary"
          onClick={onRetake}
        >
          {EXAM.retake}
        </button>
        <Link
          href={ROUTES.workbook(workbook.id)}
          className="pill bg-surface"
        >
          {EXAM.backToWorkbook}
        </Link>
      </div>
    </div>
  );
}
