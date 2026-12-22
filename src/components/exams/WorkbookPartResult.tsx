import Link from "next/link";
import { PERCENT } from "@/constants/app";
import { EXAM } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { ExamResult } from "@/domain/exams";
import { wrongBoxes, type Workbook, type WorkbookPart, type WrongBox } from "@/domain/workbook";
import { JaText } from "./JaText";
import { ScoreSummary } from "./ScoreSummary";

interface Props {
  workbook: Workbook;
  part: WorkbookPart;
  result: ExamResult;
  onRetake: () => void;
}

function WrongCard({ wrong }: { wrong: WrongBox }) {
  const { item } = wrong;
  const prompt =
    item.kind === "table"
      ? item.cells.flatMap((c) => ("given" in c ? [c.given] : [])).join(" ・ ")
      : item.prompt;
  const multi = item.kind !== "choice" && (item.kind === "table" || item.blanks.length > 1);
  return (
    <li className="sticker space-y-2 p-4">
      <p className="text-sm font-bold opacity-80">
        {multi && wrong.box !== null ? EXAM.boxN(wrong.number, wrong.box + 1) : EXAM.questionN(wrong.number)}
      </p>
      <p className="text-xl leading-loose font-bold">
        <JaText text={prompt} />
      </p>
      <p className="rounded-2xl border-[3px] border-ink bg-bad px-3 py-2">
        <span className="font-bold">{EXAM.yourAnswer}</span>{" "}
        {wrong.given ? <JaText text={wrong.given} /> : EXAM.blank}
      </p>
      <p className="rounded-2xl border-[3px] border-ink bg-good px-3 py-2">
        <span className="font-bold">{EXAM.correctAnswer}</span> <JaText text={wrong.key} />
      </p>
      {"note" in item && item.note && (
        <p>
          <span className="font-bold">{EXAM.explanation}</span> {item.note}
        </p>
      )}
    </li>
  );
}

/** Part score on the 100-point scale and every wrong answer box with its key. */
export function WorkbookPartResult({ workbook, part, result, onRetake }: Props) {
  const wrong = wrongBoxes(part, result.answers);

  return (
    <div className="space-y-5">
      <ScoreSummary
        title={`${workbook.title} · ${part.title}`}
        score={result.score}
        maxScore={result.maxScore}
        scale={PERCENT}
        unit="box"
      />

      <section className="space-y-3">
        <h2 className="font-head text-fluid-h2 font-bold">{EXAM.wrongTitle}</h2>
        {wrong.length === 0 ? (
          <p className="sticker bg-accent p-4 font-bold">{EXAM.allCorrect}</p>
        ) : (
          <ol className="space-y-3">
            {wrong.map((w) => (
              <WrongCard
                key={`${w.item.id}:${w.box}`}
                wrong={w}
              />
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
          href={ROUTES.workbook(workbook.id)}
          className="pill bg-surface"
        >
          {EXAM.backToWorkbook}
        </Link>
      </div>
    </div>
  );
}
