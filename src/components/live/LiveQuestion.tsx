"use client";

import { ConjugationTable, ExerciseContext, ItemCard } from "@/components/exams/WorkbookGroupView";
import type { LiveContent } from "@/domain/live-class";
import type { WorkbookAnswer } from "@/domain/workbook";

interface Props {
  content: LiveContent;
  number: number;
  answer?: WorkbookAnswer;
  /** The answer key is in `content`: mark what is right and wrong. */
  revealed: boolean;
  tally?: readonly number[] | null;
  /** Without it the question can only be read. */
  onAnswer?: (answer: WorkbookAnswer) => void;
}

/** One question with its pictures, examples and word box, on both live screens. */
export function LiveQuestion({ content, number, answer, revealed, tally, onAnswer }: Props) {
  const [item] = content.items;
  const change = (a: WorkbookAnswer) => onAnswer?.(a);
  return (
    <fieldset
      disabled={!onAnswer}
      className="@container min-w-0 space-y-4"
    >
      <legend className="sr-only">{content.title}</legend>
      {content.instruction && <p className="whitespace-pre-line text-muted">{content.instruction}</p>}
      <ExerciseContext group={content} />
      {item.kind === "table" ? (
        <ConjugationTable
          group={content}
          numberOf={new Map([[item.id, number]])}
          answers={{ [item.id]: answer ?? null }}
          locked={revealed}
          onAnswer={(_, a) => change(a)}
        />
      ) : (
        <ItemCard
          item={item}
          number={number}
          answer={answer}
          locked={revealed}
          tally={tally}
          onAnswer={change}
        />
      )}
    </fieldset>
  );
}
