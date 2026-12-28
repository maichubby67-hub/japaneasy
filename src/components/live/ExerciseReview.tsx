import { JaText } from "@/components/exams/JaText";
import { ConjugationTable, ExerciseContext, ItemCard } from "@/components/exams/WorkbookGroupView";
import { LIVE } from "@/constants/labels.vi";
import { choiceTally, keyAnswer, toPublicContent, type LiveAnswerRow, type LiveExercise } from "@/domain/live-class";

interface Props {
  exercise: LiveExercise;
  revealed: boolean;
  answers: readonly LiveAnswerRow[];
}

const ignore = () => {};

/** One whole exercise on the projector; with the key and what the class answered once it is revealed. */
export function ExerciseReview({ exercise, revealed, answers }: Props) {
  const { group, firstNumber } = exercise;
  const shown = revealed ? group : toPublicContent(group);
  const isTable = group.items.every((i) => i.kind === "table");
  const answersTo = (id: string) => answers.filter((a) => a.liveQuestionId === id);

  return (
    <fieldset
      disabled
      className="@container min-w-0 space-y-4"
    >
      <legend className="font-head text-2xl font-bold">{group.title}</legend>
      {group.instruction && (
        <p className="whitespace-pre-line text-muted">
          <JaText
            text={group.instruction}
            mixed
          />
        </p>
      )}
      <ExerciseContext group={shown} />
      {isTable ? (
        <ConjugationTable
          group={shown}
          numberOf={new Map(group.items.map((item, i) => [item.id, firstNumber + i]))}
          answers={revealed ? Object.fromEntries(group.items.map((item) => [item.id, keyAnswer(item)])) : {}}
          locked={revealed}
          isKey={revealed}
          onAnswer={ignore}
        />
      ) : (
        <ol className="space-y-4">
          {shown.items.map((item, i) => {
            if (item.kind === "table") return null;
            const own = answersTo(item.id);
            return (
              <li
                key={item.id}
                className="space-y-1 border-t border-[color:var(--line)] pt-4 first:border-t-0 first:pt-0"
              >
                <ItemCard
                  item={item}
                  number={firstNumber + i}
                  answer={revealed ? keyAnswer(item) : undefined}
                  locked={revealed}
                  isKey={revealed}
                  tally={revealed ? choiceTally(item, own) : null}
                  onAnswer={ignore}
                />
                {revealed && own.length > 0 && (
                  <p className="font-bold text-muted">
                    {LIVE.rightOf(own.filter((a) => a.score === a.maxScore).length, own.length)}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </fieldset>
  );
}
