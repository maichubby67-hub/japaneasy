"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { CheckCircle2, RotateCcw, Send, XCircle } from "lucide-react";
import { LONG_CHOICE_LENGTH } from "@/constants/app";
import { EXAM } from "@/constants/labels.vi";
import {
  boxFeedback,
  gradeGroup,
  isItemAnswered,
  percentScore,
  splitInline,
  type Blank,
  type WorkbookAnswer,
  type WorkbookGroup,
  type WorkbookItem,
} from "@/domain/workbook";
import { plainText } from "@/domain/furigana";
import { workbookImageQuery } from "@/lib/workbooks";
import { JaText } from "./JaText";

export interface GroupViewProps {
  group: WorkbookGroup;
  numberOf: Map<string, number>;
  answers: Record<string, WorkbookAnswer>;
  /** After submitting: answers are locked and right/wrong is shown. */
  locked: boolean;
  /** Live class: said instead of the score or the submit button. Answers can only be read. */
  notice?: string;
  onAnswer: (itemId: string, answer: WorkbookAnswer) => void;
  onSubmit: () => void;
  /** Left out when the first submission is the one that counts. */
  onRetake?: () => void;
  submitting?: boolean;
  /** Why the last submission did not go through. */
  problem?: string | null;
}

const FIELD = "field min-w-0 px-3 py-1.5 text-xl leading-normal disabled:opacity-100";
/** Short boxes for particles and single words, wide boxes for sentences. */
const INLINE_WIDTH = { exact: "w-28", sentence: "w-full sm:w-80", contains: "w-full sm:w-80" };

/** Two questions side by side where the exercise is wide enough, one below the other where it is not. */
const ITEMS = "grid grid-cols-1 gap-x-10 gap-y-4 @3xl:grid-cols-2";
/** A line above every question except those of the first row. */
const ITEM =
  "@container min-w-0 border-t border-[color:var(--line)] pt-4 first:border-t-0 first:pt-0 @3xl:nth-2:border-t-0 @3xl:nth-2:pt-0";

function boxValues(answer: WorkbookAnswer | undefined, count: number): string[] {
  const values = Array.isArray(answer) ? answer : [];
  return Array.from({ length: count }, (_, i) => values[i] ?? "");
}

function BlankInput({
  blank,
  value,
  label,
  locked,
  className,
  grows = false,
  onChange,
}: {
  blank: Blank;
  value: string;
  label: string;
  locked: boolean;
  className: string;
  /** A box of its own line: grows downwards, so a long sentence stays readable in a narrow column. */
  grows?: boolean;
  onChange: (v: string) => void;
}) {
  const { correct } = boxFeedback(blank, value);
  const shared = {
    lang: "ja",
    autoComplete: "off",
    value,
    disabled: locked,
    "aria-label": label,
    "aria-invalid": locked && !correct ? true : undefined,
    "data-state": locked ? (correct ? "good" : "bad") : undefined,
  };
  if (grows) {
    return (
      <textarea
        {...shared}
        rows={1}
        // An answer is one sentence: a pasted line break or Enter adds nothing to it.
        onChange={(e) => onChange(e.target.value.replace(/\r?\n/gu, ""))}
        className={`${FIELD} field-sizing-content resize-none ${className}`}
      />
    );
  }
  return (
    <input
      {...shared}
      type="text"
      onChange={(e) => onChange(e.target.value)}
      className={`${FIELD} ${className}`}
    />
  );
}

function KeyLine({
  blank,
  value,
  label,
  isKey = false,
}: {
  blank: Blank;
  value: string;
  label?: string;
  /** The box holds the key: repeat it below when it has readings to show. */
  isKey?: boolean;
}) {
  const { correct, key } = boxFeedback(blank, value);
  if (correct && !(isKey && blank.keyText)) return null;
  return (
    <p className="text-base text-sage">
      <span className="font-bold">{label ?? EXAM.keyIs}</span> <JaText text={key} />
    </p>
  );
}

function Note({ item, locked }: { item: WorkbookItem; locked: boolean }) {
  if (!locked || !("note" in item) || !item.note) return null;
  return (
    <p className="text-base text-muted">
      <span className="font-bold">{EXAM.explanation}</span> <JaText
        text={item.note}
        mixed
      />
    </p>
  );
}

export function ItemCard({
  item,
  number,
  answer,
  locked,
  isKey = false,
  tally,
  onAnswer,
}: {
  item: Exclude<WorkbookItem, { kind: "table" }>;
  number: number;
  answer: WorkbookAnswer | undefined;
  locked: boolean;
  /** Live class: the answer shown is the key itself. */
  isKey?: boolean;
  /** Live class: how many students picked each choice. */
  tally?: readonly number[] | null;
  onAnswer: (a: WorkbookAnswer) => void;
}) {
  if (item.kind === "choice") {
    return (
      <div className={`space-y-3 ${ITEM}`}>
        <p className="flex gap-3 text-xl leading-loose">
          <span className="shrink-0 text-muted">{number}.</span>
          <JaText text={item.prompt} />
        </p>
        <div className={`grid gap-2 ${item.choices.some((c) => plainText(c).length > LONG_CHOICE_LENGTH) ? "" : "@md:grid-cols-2 @3xl:grid-cols-4"}`}>
          {item.choices.map((c, i) => {
            const picked = answer === i;
            const tone = locked
              ? i === item.correctIndex
                ? "bg-good"
                : picked
                  ? "bg-bad"
                  : ""
              : "";
            return (
              <button
                key={c}
                type="button"
                disabled={locked}
                aria-pressed={picked}
                onClick={() => onAnswer(i)}
                className={`choice text-lg leading-loose ${tone}`}
              >
                {String.fromCharCode(65 + i)}. <JaText text={c} />
                {tally && <span className="ml-4 font-bold">{tally[i]}</span>}
              </button>
            );
          })}
        </div>
        <Note
          item={item}
          locked={locked}
        />
      </div>
    );
  }

  const values = boxValues(answer, item.blanks.length);
  const setBox = (i: number, v: string) => {
    const next = [...values];
    next[i] = v;
    onAnswer(next);
  };
  const multi = item.blanks.length > 1;
  const label = (i: number) => (multi ? EXAM.boxN(number, i + 1) : EXAM.answerLabel(number));

  return (
    <div className={`space-y-2 ${ITEM}`}>
      {item.inline ? (
        <p className="flex gap-3 text-xl leading-[2.6]">
          <span className="shrink-0 text-muted">{number}.</span>
          <span>
            {splitInline(item.prompt).map((piece, i) => (
              <span key={i}>
                <JaText text={piece.text} />
                {i < item.blanks.length && (
                  <>
                    {piece.marker.startsWith("（") && <span lang="ja">（</span>}
                    <BlankInput
                      blank={item.blanks[i]}
                      value={values[i]}
                      label={label(i)}
                      locked={locked}
                      className={`mx-1 inline-block align-middle ${INLINE_WIDTH[item.blanks[i].mode]}`}
                      onChange={(v) => setBox(i, v)}
                    />
                    {piece.marker.startsWith("（") && <span lang="ja">）</span>}
                  </>
                )}
              </span>
            ))}
          </span>
        </p>
      ) : (
        <>
          <p className="flex gap-3 text-xl leading-loose">
            <span className="shrink-0 text-muted">{number}.</span>
            <JaText text={item.prompt} />
          </p>
          {item.blanks.map((blank, i) => (
            <div
              key={i}
              className="space-y-1 pl-7"
            >
              <label className="flex items-center gap-2">
                {blank.prefix && (
                  <span
                    lang="ja"
                    className="shrink-0 text-muted"
                  >
                    <JaText text={blank.prefix} />
                  </span>
                )}
                <BlankInput
                  blank={blank}
                  value={values[i]}
                  label={label(i)}
                  locked={locked}
                  className="w-full"
                  grows
                  onChange={(v) => setBox(i, v)}
                />
              </label>
              {locked && (
                <KeyLine
                  blank={blank}
                  value={values[i]}
                  isKey={isKey}
                />
              )}
            </div>
          ))}
        </>
      )}
      {locked && item.inline && (
        <div className="pl-7">
          {item.blanks.map((blank, i) => (
            <KeyLine
              key={i}
              blank={blank}
              value={values[i]}
              isKey={isKey}
              label={multi ? EXAM.boxKey(i + 1) : undefined}
            />
          ))}
        </div>
      )}
      <Note
        item={item}
        locked={locked}
      />
    </div>
  );
}

export function ConjugationTable({
  group,
  numberOf,
  answers,
  locked,
  isKey = false,
  onAnswer,
}: Pick<GroupViewProps, "group" | "numberOf" | "answers" | "locked" | "onAnswer"> & { isKey?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-x-2 border-spacing-y-1 text-lg">
        {group.columns && (
          <thead>
            <tr>
              <th className="w-8" />
              {group.columns.map((c) => (
                <th
                  key={c}
                  lang="ja"
                  className="text-left text-base font-bold text-muted"
                >
                  <JaText text={c} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {group.items.map((item) => {
            if (item.kind !== "table") return null;
            const number = numberOf.get(item.id) ?? 0;
            const blankIndex = new Map<number, number>();
            item.cells.forEach((c, ci) => {
              if ("blank" in c) blankIndex.set(ci, blankIndex.size);
            });
            const values = boxValues(answers[item.id], blankIndex.size);
            return (
              <tr key={item.id}>
                <td className="align-top pt-2 text-muted">{number}.</td>
                {item.cells.map((cell, ci) => {
                  if ("given" in cell) {
                    return (
                      <td
                        key={ci}
                        className="whitespace-nowrap pt-1 align-top leading-loose"
                      >
                        <JaText text={cell.given} />
                      </td>
                    );
                  }
                  const i = blankIndex.get(ci) ?? 0;
                  return (
                    <td
                      key={ci}
                      className="align-top"
                    >
                      <BlankInput
                        blank={cell.blank}
                        value={values[i]}
                        label={EXAM.boxN(number, i + 1)}
                        locked={locked}
                        className="w-full min-w-24"
                        onChange={(v) => {
                          const next = [...values];
                          next[i] = v;
                          onAnswer(item.id, next);
                        }}
                      />
                      {locked && (
                        <KeyLine
                          blank={cell.blank}
                          value={values[i]}
                          isKey={isKey}
                        />
                      )}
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

/** A textbook picture from private storage; its place is kept while the link loads. */
function ExerciseImage({ image, alt }: { image: NonNullable<WorkbookGroup["images"]>[number]; alt: string }) {
  const { data: url } = useQuery(workbookImageQuery(image.src));
  const className = "h-auto w-full max-w-5xl rounded-xl border border-[color:var(--line)]";
  if (!url) {
    return (
      <div
        className={className}
        style={{ aspectRatio: `${image.width} / ${image.height}` }}
      />
    );
  }
  return (
    <Image
      src={url}
      width={image.width}
      height={image.height}
      alt={alt}
      unoptimized
      className={className}
    />
  );
}

/** What a question needs from its exercise: pictures, examples and the word box. */
export function ExerciseContext({ group }: { group: WorkbookGroup }) {
  return (
    <>
      {group.images?.map((img, i) => (
        <ExerciseImage
          key={img.src}
          image={img}
          alt={EXAM.exerciseImage(i + 1)}
        />
      ))}
      {(group.examples || group.wordBox) && (
        <div className="grid gap-3 lg:grid-cols-2">
          {group.examples && (
            <div className="field px-3 py-2">
              <p className="text-sm font-bold text-sage">{EXAM.examplesTitle}</p>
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
            <div className="field mint-dots px-3 py-2">
              <p className="text-sm font-bold text-sage">{EXAM.wordBoxTitle}</p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {group.wordBox.map((w, i) => (
                  <li
                    key={i}
                    className={`rounded-full border border-[color:var(--line-strong)] bg-surface px-3 text-lg leading-loose ${w.used ? "line-through opacity-50" : ""}`}
                  >
                    <JaText text={w.text} />
                    {w.used && <span className="sr-only"> ({EXAM.wordUsed})</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** One exercise with its own submit: header, items, then submit or the result. */
export function WorkbookGroupView(props: GroupViewProps) {
  const { group, numberOf, answers, locked, onAnswer, onSubmit, onRetake, submitting = false, problem, notice } = props;
  const isTable = group.items.every((i) => i.kind === "table");
  const answered = group.items.filter((item) => isItemAnswered(item, answers[item.id])).length;
  const total = group.items.length;
  const grade = gradeGroup(group, answers);

  return (
    <section
      id={group.id}
      className="panel scroll-mt-24 overflow-hidden"
    >
      <header className="space-y-3 border-b border-[color:var(--line)] bg-[color:var(--petal)]/40 p-4 md:p-5">
        <h2 className="font-head text-fluid-h2">{group.title}</h2>
        {group.instruction && (
          <p>
            <JaText
              text={group.instruction}
              mixed
            />
          </p>
        )}
        <ExerciseContext group={group} />
      </header>

      <fieldset
        disabled={notice !== undefined}
        className="@container min-w-0 p-4 md:p-5"
      >
        {isTable ? (
          <ConjugationTable {...props} />
        ) : (
          <div className={ITEMS}>
            {group.items.map((item) =>
              item.kind === "table" ? null : (
                <ItemCard
                  key={item.id}
                  item={item}
                  number={numberOf.get(item.id) ?? 0}
                  answer={answers[item.id]}
                  locked={locked}
                  onAnswer={(a) => onAnswer(item.id, a)}
                />
              ),
            )}
          </div>
        )}
      </fieldset>

      <footer className="flex flex-wrap items-center gap-3 border-t border-[color:var(--line)] px-4 py-3 md:px-5">
        {notice !== undefined ? (
          <p className={`rounded-2xl px-4 py-2 font-bold ${locked ? "bg-stripe" : "bg-[color:var(--pick)]"}`}>{notice}</p>
        ) : locked ? (
          <>
            <span className={`pill ${grade.score === grade.maxScore ? "bg-good" : "bg-surface"}`}>
              {grade.score === grade.maxScore ? (
                <CheckCircle2
                  aria-hidden
                  size={18}
                />
              ) : (
                <XCircle
                  aria-hidden
                  size={18}
                />
              )}
              {EXAM.exerciseScore(grade.score, grade.maxScore, percentScore(grade.score, grade.maxScore))}
            </span>
            {onRetake && (
              <button
                type="button"
                className="pill bg-surface"
                onClick={onRetake}
              >
                <RotateCcw
                  aria-hidden
                  size={18}
                />
                {EXAM.retakeExercise}
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className="pill bg-primary"
              disabled={answered < total || submitting}
              onClick={onSubmit}
            >
              <Send
                aria-hidden
                size={18}
              />
              {submitting ? EXAM.submitting : EXAM.submitExercise}
            </button>
            <span className="text-muted">{EXAM.answeredCount(answered, total)}</span>
            {problem && <span role="alert">{problem}</span>}
          </>
        )}
      </footer>
    </section>
  );
}
