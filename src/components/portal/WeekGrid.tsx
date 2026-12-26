import { PORTAL } from "@/constants/labels.vi";
import { dayOf, deadlineTone, type DeadlineTone } from "@/domain/calendar";
import { sharePercent } from "@/domain/progress";
import type { IsoDate } from "@/domain/types";
import type { CalendarHomework, CalendarSession, CalendarWeek } from "@/lib/teacher-calendar";
import { SubmittedBar } from "./ProgressPair";

/** What is open in the panel below the calendar. */
export type Selection = { kind: "session"; id: string } | { kind: "homework"; id: string };

const TONE_BOX: Record<DeadlineTone, string> = {
  due: "bg-[color:var(--event-due)]",
  complete: "bg-[color:var(--event-complete)]",
  overdue: "bg-[color:var(--event-overdue)]",
};
const TEACHING_BOX = "bg-[color:var(--event-teaching)]";

const LEGEND = [
  { box: TEACHING_BOX, label: PORTAL.legend.teaching },
  { box: TONE_BOX.due, label: PORTAL.legend.due },
  { box: TONE_BOX.complete, label: PORTAL.legend.complete },
  { box: TONE_BOX.overdue, label: PORTAL.legend.overdue },
];

/** Decorations only: the same facts are in the text and the accessible name. */
const TONE_STICKER: Record<DeadlineTone, string> = {
  due: "sticker-lavender",
  complete: "sticker-star",
  overdue: "sticker-lavender",
};
function sessionSticker({ level, sessionNo }: CalendarSession) {
  if (sessionNo !== 1) return "sticker-blueberry";
  return level === "N4" ? "sticker-sakura" : "sticker-mint";
}

export function WeekLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {LEGEND.map((l) => (
        <span
          key={l.label}
          className="flex items-center gap-1.5"
        >
          <span
            aria-hidden
            className={`size-3 rounded ${l.box}`}
          />
          {l.label}
        </span>
      ))}
    </div>
  );
}

function EventCard({
  box,
  sticker,
  title,
  label,
  selected,
  onSelect,
  children,
}: {
  box: string;
  sticker: string;
  title: string;
  /** Accessible name when the visible text does not say enough. */
  label?: string;
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      className={`event planner-hand relative w-full p-2.5 text-left text-sm leading-snug ${box}`}
      onClick={onSelect}
    >
      <span
        aria-hidden
        className={`planner-sticker -right-1.5 -top-2.5 size-7 ${sticker}`}
      />
      <span className="block break-words pr-4 font-bold">{title}</span>
      {children}
    </button>
  );
}

interface Props {
  days: IsoDate[];
  today: IsoDate;
  week: CalendarWeek;
  selection: Selection | null;
  onSelect: (selection: Selection) => void;
}

/** Monday to Sunday without hours: only teaching sessions and homework deadlines. */
export function WeekGrid({ days, today, week, selection, onSelect }: Props) {
  const now = new Date();
  const isSelected = (kind: Selection["kind"], id: string) => selection?.kind === kind && selection.id === id;

  const sessionCard = (s: CalendarSession) => (
    <EventCard
      key={s.id}
      box={TEACHING_BOX}
      sticker={sessionSticker(s)}
      title={PORTAL.lessonOf(s.level, s.lesson)}
      selected={isSelected("session", s.id)}
      onSelect={() => onSelect({ kind: "session", id: s.id })}
    >
      <span className="block">{PORTAL.sessionTopic(s.sessionNo, s.content)}</span>
    </EventCard>
  );
  const homeworkCard = (h: CalendarHomework) => {
    const tone = deadlineTone(h, now);
    return (
      <EventCard
        key={h.id}
        box={TONE_BOX[tone]}
        sticker={TONE_STICKER[tone]}
        title={h.title}
        label={PORTAL.deadlineCard(h.title, h.submitted, h.recipients, PORTAL.legend[tone])}
        selected={isSelected("homework", h.id)}
        onSelect={() => onSelect({ kind: "homework", id: h.id })}
      >
        <span className="block">{h.levels || h.audience}</span>
        <SubmittedBar
          percent={sharePercent(h.submitted, h.recipients) ?? 0}
          text={PORTAL.submittedOf(h.submitted, h.recipients)}
        />
      </EventCard>
    );
  };

  return (
    <ol className="planner-board grid flex-1 xl:grid-cols-7">
      {days.map((day, i) => (
        <li
          key={day}
          aria-current={day === today ? "date" : undefined}
          className="planner-day flex min-w-0 flex-col gap-3 p-2"
        >
          <div className="flex items-center justify-between gap-1">
            <span
              title={PORTAL.weekdays[i]}
              className="pl-0.5 text-sm font-bold tracking-wide text-muted"
            >
              {PORTAL.weekdaysShort[i]}
            </span>
            <span className="planner-date planner-hand font-bold">{Number(day.slice(-2))}</span>
          </div>
          {week.sessions.filter((s) => s.teachDate === day).map(sessionCard)}
          {week.homework.filter((h) => dayOf(h.dueAt) === day).map(homeworkCard)}
        </li>
      ))}
    </ol>
  );
}
