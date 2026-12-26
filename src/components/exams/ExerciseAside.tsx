import { ArrowLeft, CalendarClock, CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { EXAM } from "@/constants/labels.vi";
import { ProgressBar } from "./ProgressBar";

interface Props {
  backHref: string;
  backLabel: string;
  eyebrow: string;
  title: string;
  /** Homework deadline; `late` once it has passed with work still open. */
  due?: { label: string; late: boolean };
  /** Exercises submitted so far. */
  submitted: number;
  /** Score line, or null while nothing is graded. */
  score: string | null;
  /** `percent` is null until the exercise is submitted; `id` is its anchor on the page. */
  exercises: { id: string; title: string; percent: number | null }[];
  note?: string;
  /** Autosave state, announced as it changes. */
  status?: string | null;
  /** The page has a top bar that stays in view. */
  belowTopBar?: boolean;
}

/** Beside a page of exercises: where the student is, and a way to jump to each one. */
export function ExerciseAside({
  backHref,
  backLabel,
  eyebrow,
  title,
  due,
  submitted,
  score,
  exercises,
  note,
  status = null,
  belowTopBar = false,
}: Props) {
  return (
    <aside className={`panel space-y-4 self-start p-4 lg:sticky ${belowTopBar ? "lg:top-24" : "lg:top-4"}`}>
      <Link
        href={backHref}
        className="flex items-center gap-1 text-sm text-muted"
      >
        <ArrowLeft
          aria-hidden
          size={16}
        />
        {backLabel}
      </Link>
      <div>
        <p className="text-sm text-muted">{eyebrow}</p>
        <h1 className="font-head text-fluid-h2">{title}</h1>
      </div>
      {due && (
        <p
          className={`flex items-center gap-2 rounded-xl px-3 py-2 font-bold ${
            due.late ? "bg-[color:var(--event-overdue)]" : "bg-[color:var(--event-due)]"
          }`}
        >
          <CalendarClock
            aria-hidden
            size={20}
            className="shrink-0"
          />
          {due.label}
        </p>
      )}
      <div className="space-y-1">
        <ProgressBar
          value={submitted}
          total={exercises.length}
        />
        <p className="text-sm">{EXAM.exercisesDone(submitted, exercises.length)}</p>
        {score && <p className="text-sm font-bold text-sage">{score}</p>}
      </div>
      <nav
        aria-label={EXAM.exerciseList}
        className="hidden lg:block"
      >
        <ul className="grid grid-cols-1 gap-1">
          {exercises.map(({ id, title: name, percent }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-[color:var(--petal)]"
              >
                {percent !== null ? (
                  <CheckCircle2
                    aria-hidden
                    size={16}
                    className="shrink-0 text-sage"
                  />
                ) : (
                  <Circle
                    aria-hidden
                    size={16}
                    className="shrink-0 text-muted"
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{name}</span>
                {percent !== null && <span className="shrink-0 text-muted">{percent}</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {status && (
        <p
          role="status"
          className="text-sm text-muted"
        >
          {status}
        </p>
      )}
      {note && <p className="hidden text-xs text-muted lg:block">{note}</p>}
    </aside>
  );
}
