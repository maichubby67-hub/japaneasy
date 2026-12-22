"use client";

import { EXAM } from "@/constants/labels.vi";
import {
  splitInline,
  type Blank,
  type WorkbookAnswer,
  type WorkbookGroup,
  type WorkbookItem,
} from "@/domain/workbook";
import { JaText } from "./JaText";

interface Props {
  group: WorkbookGroup;
  numberOf: Map<string, number>;
  answers: Record<string, WorkbookAnswer>;
  onAnswer: (itemId: string, answer: WorkbookAnswer) => void;
}

const INPUT =
  "min-w-0 rounded-2xl border-[3px] border-ink bg-surface px-3 py-1.5 text-xl leading-normal";
/** Short boxes for particles and single words, wide boxes for sentences. */
const INLINE_WIDTH = { exact: "w-28", sentence: "w-full sm:w-80", contains: "w-full sm:w-80" };

function BlankInput({
  blank,
  value,
  label,
  className,
  onChange,
}: {
  blank: Blank;
  value: string;
  label: string;
  className: string;
  onChange: (v: string) => void;
}) {
  return (
    <input
      type="text"
      lang="ja"
      autoComplete="off"
      value={value}
      placeholder={blank.mode === "exact" ? undefined : EXAM.typePlaceholder}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className={`${INPUT} ${className}`}
    />
  );
}

function boxValues(answer: WorkbookAnswer | undefined, count: number): string[] {
  const values = Array.isArray(answer) ? answer : [];
  return Array.from({ length: count }, (_, i) => values[i] ?? "");
}

function ItemCard({
  item,
  number,
  answer,
  onAnswer,
}: {
  item: Exclude<WorkbookItem, { kind: "table" }>;
  number: number;
  answer: WorkbookAnswer | undefined;
  onAnswer: (a: WorkbookAnswer) => void;
}) {
  if (item.kind === "choice") {
    return (
      <div className="sticker space-y-3 p-4 md:p-5">
        <p className="flex gap-3 text-xl leading-loose font-bold">
          <span className="shrink-0 opacity-70">{number}.</span>
          <JaText text={item.prompt} />
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {item.choices.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-pressed={answer === i}
              onClick={() => onAnswer(i)}
              className={`choice text-lg leading-loose ${answer === i ? "bg-primary" : ""}`}
            >
              {String.fromCharCode(65 + i)}. <JaText text={c} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  const values = boxValues(answer, item.blanks.length);
  const setBox = (i: number, v: string) => {
    const next = [...values];
    next[i] = v;
    onAnswer(next);
  };
  const label = (i: number) =>
    item.blanks.length > 1 ? EXAM.boxN(number, i + 1) : EXAM.answerLabel(number);

  if (item.inline) {
    const pieces = splitInline(item.prompt);
    return (
      <div className="sticker p-4 md:p-5">
        <p className="flex gap-3 text-xl leading-[2.6] font-bold">
          <span className="shrink-0 opacity-70">{number}.</span>
          <span>
            {pieces.map((piece, i) => (
              <span key={i}>
                <JaText text={piece.text} />
                {i < item.blanks.length && (
                  <>
                    {piece.marker.startsWith("（") && <span lang="ja">（</span>}
                    <BlankInput
                      blank={item.blanks[i]}
                      value={values[i]}
                      label={label(i)}
                      className={`mx-1 inline-block align-middle font-normal ${INLINE_WIDTH[item.blanks[i].mode]}`}
                      onChange={(v) => setBox(i, v)}
                    />
                    {piece.marker.startsWith("（") && <span lang="ja">）</span>}
                  </>
                )}
              </span>
            ))}
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="sticker space-y-3 p-4 md:p-5">
      <p className="flex gap-3 text-xl leading-loose font-bold">
        <span className="shrink-0 opacity-70">{number}.</span>
        <JaText text={item.prompt} />
      </p>
      {item.blanks.map((blank, i) => (
        <label
          key={i}
          className="flex items-center gap-2"
        >
          {blank.prefix && (
            <span
              lang="ja"
              className="shrink-0 font-bold"
            >
              {blank.prefix}
            </span>
          )}
          <BlankInput
            blank={blank}
            value={values[i]}
            label={label(i)}
            className="w-full"
            onChange={(v) => setBox(i, v)}
          />
        </label>
      ))}
    </div>
  );
}

function ConjugationTable({ group, numberOf, answers, onAnswer }: Props) {
  return (
    <div className="sticker overflow-x-auto p-3 md:p-4">
      <table className="w-full border-separate border-spacing-2 text-lg">
        {group.columns && (
          <thead>
            <tr>
              <th className="w-8" />
              {group.columns.map((c) => (
                <th
                  key={c}
                  lang="ja"
                  className="text-left text-base font-bold"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {group.items.map((item) => {
            if (item.kind !== "table") return null;
            const number = numberOf.get(item.id) ?? 0;
            const blankCount = item.cells.filter((c) => "blank" in c).length;
            const values = boxValues(answers[item.id], blankCount);
            let box = -1;
            return (
              <tr key={item.id}>
                <td className="font-bold opacity-70">{number}.</td>
                {item.cells.map((cell, ci) => {
                  if ("given" in cell) {
                    return (
                      <td
                        key={ci}
                        className="font-bold whitespace-nowrap leading-loose"
                      >
                        <JaText text={cell.given} />
                      </td>
                    );
                  }
                  box += 1;
                  const i = box;
                  return (
                    <td key={ci}>
                      <BlankInput
                        blank={cell.blank}
                        value={values[i]}
                        label={EXAM.boxN(number, i + 1)}
                        className="w-full min-w-24"
                        onChange={(v) => {
                          const next = [...values];
                          next[i] = v;
                          onAnswer(item.id, next);
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** One exercise: title, instruction, examples, word box, then its items. */
export function WorkbookGroupView(props: Props) {
  const { group, numberOf, answers, onAnswer } = props;
  const isTable = group.items.every((i) => i.kind === "table");
  return (
    <section className="space-y-3">
      <div className="space-y-2 rounded-3xl border-[3px] border-ink bg-accent p-4">
        <h2 className="font-head text-fluid-h2 font-bold">{group.title}</h2>
        {group.instruction && <p className="font-bold">{group.instruction}</p>}
        {group.examples && (
          <div className="rounded-2xl border-[3px] border-ink bg-surface px-3 py-2">
            <p className="text-sm font-bold">{EXAM.examplesTitle}</p>
            {group.examples.map((ex, i) => (
              <p
                key={i}
                className="text-lg leading-loose"
              >
                <JaText text={ex} />
              </p>
            ))}
          </div>
        )}
        {group.wordBox && (
          <div className="rounded-2xl border-[3px] border-ink bg-surface px-3 py-2">
            <p className="text-sm font-bold">{EXAM.wordBoxTitle}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {group.wordBox.map((w, i) => (
                <li
                  key={i}
                  className={`rounded-full border-2 border-ink px-3 text-lg leading-loose ${w.used ? "line-through opacity-60" : ""}`}
                >
                  <JaText text={w.text} />
                  {w.used && <span className="sr-only"> ({EXAM.wordUsed})</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {isTable ? (
        <ConjugationTable {...props} />
      ) : (
        group.items.map((item) =>
          item.kind === "table" ? null : (
            <ItemCard
              key={item.id}
              item={item}
              number={numberOf.get(item.id) ?? 0}
              answer={answers[item.id]}
              onAnswer={(a) => onAnswer(item.id, a)}
            />
          ),
        )
      )}
    </section>
  );
}
