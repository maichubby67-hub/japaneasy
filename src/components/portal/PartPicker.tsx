import { BANK } from "@/constants/labels.vi";

export interface ExercisePart {
  /** "bai-26/rb" */
  id: string;
  lesson: number;
  title: string;
  exercises: { id: string; title: string; questions: number }[];
}

interface Props {
  part: ExercisePart;
  /** Every exercise picked in the form, of any part. */
  picked: string[];
  onChange: (picked: string[]) => void;
}

/** One workbook part: pick it whole, or open it and pick exercises. */
export function PartPicker({ part, picked, onChange }: Props) {
  const ids = part.exercises.map((e) => e.id);
  const own = ids.filter((id) => picked.includes(id));
  const without = (removed: string[]) => picked.filter((id) => !removed.includes(id));
  const toggle = (changed: string[], on: boolean) => onChange(on ? [...without(changed), ...changed] : without(changed));

  return (
    <details className="rounded-2xl border-[1.5px] border-[color:var(--line)] px-4 py-2">
      <summary className="flex cursor-pointer items-center gap-3 py-1">
        <input
          type="checkbox"
          aria-label={part.title}
          checked={own.length === ids.length}
          ref={(box) => {
            if (box) box.indeterminate = own.length > 0 && own.length < ids.length;
          }}
          className="size-5"
          onChange={(e) => toggle(ids, e.target.checked)}
        />
        <span className="min-w-0 flex-1 font-bold">{part.title}</span>
        <span className="text-sm text-muted">{BANK.pickedOf(own.length, ids.length)}</span>
      </summary>
      <ul className="pl-8">
        {part.exercises.map((e) => (
          <li key={e.id}>
            <label className="flex min-h-10 cursor-pointer items-center gap-3 border-t border-[color:var(--line)] py-1.5">
              <input
                type="checkbox"
                checked={picked.includes(e.id)}
                className="size-5"
                onChange={(event) => toggle([e.id], event.target.checked)}
              />
              <span className="min-w-0 flex-1">{e.title}</span>
              <span className="shrink-0 text-sm text-muted">{BANK.questionCount(e.questions)}</span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}
