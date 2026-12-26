import { BookOpen, CalendarClock, CircleAlert, CircleCheck, Plus } from "lucide-react";
import { PORTAL } from "@/constants/labels.vi";
import { dayMonth, dayOf, deadlineTone, type DeadlineTone } from "@/domain/calendar";
import { sharePercent } from "@/domain/progress";
import type { IsoDate } from "@/domain/types";
import type { CalendarHomework, CalendarSession, CalendarWeek } from "@/lib/teacher-calendar";

/** What is open in the panel below the calendar. */
export type Selection = { kind: "session"; id: string } | { kind: "homework"; id: string };

const TONE_STYLE: Record<DeadlineTone, { box: string; Icon: typeof BookOpen }> = {
  due: { box: "bg-[color:var(--event-due)]", Icon: CalendarClock },
  complete: { box: "bg-[color:var(--event-complete)]", Icon: CircleCheck },
  overdue: { box: "bg-[color:var(--event-overdue)]", Icon: CircleAlert },
};
const TEACHING_BOX = "bg-[color:var(--event-teaching)]";

const LEGEND = [
  { box: TEACHING_BOX, label: PORTAL.legend.teaching },
  { box: TONE_STYLE.due.box, label: PORTAL.legend.due },
  { box: TONE_STYLE.complete.box, label: PORTAL.legend.complete },
  { box: TONE_STYLE.overdue.box, label: PORTAL.legend.overdue },
];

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
            className={`size-3.5 rounded ${l.box}`}
          />
          {l.label}
        </span>
      ))}
    </div>
  );
}

function EventCard({
  box,
  Icon,
  title,
  lines,
  selected,
  onSelect,
}: {
  box: string;
  Icon: typeof BookOpen;
  title: string;
  lines: string[];
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`event w-full p-2.5 text-left text-sm leading-snug ${box}`}
      onClick={onSelect}
    >
      <span className="flex items-start gap-1.5 font-bold">
        <Icon
          aria-hidden
          size={16}
          className="mt-0.5 shrink-0"
        />
        <span className="min-w-0">{title}</span>
      </span>
      {lines.filter(Boolean).map((line) => (
        <span
          key={line}
          className="block"
        >
          {line}
        </span>
      ))}
    </button>
  );
}

interface Props {
  days: IsoDate[];
  today: IsoDate;
  week: CalendarWeek;
  selection: Selection | null;
  onSelect: (selection: Selection) => void;
  onAdd: (day: IsoDate) => void;
}

/** Monday to Sunday without hours: only teaching sessions and homework deadlines. */
export function WeekGrid({ days, today, week, selection, onSelect, onAdd }: Props) {
  const now = new Date();
  const isSelected = (kind: Selection["kind"], id: string) => selection?.kind === kind && selection.id === id;

  const sessionCard = (s: CalendarSession) => (
    <EventCard
      key={s.id}
      box={TEACHING_BOX}
      Icon={BookOpen}
      title={PORTAL.classLesson(s.className, s.lesson)}
      lines={[PORTAL.sessionLevel(s.sessionNo, s.level), s.content]}
      selected={isSelected("session", s.id)}
      onSelect={() => onSelect({ kind: "session", id: s.id })}
    />
  );
  const homeworkCard = (h: CalendarHomework) => {
    const { box, Icon } = TONE_STYLE[deadlineTone(h, now)];
    return (
      <EventCard
        key={h.id}
        box={box}
        Icon={Icon}
        title={PORTAL.deadlineOf(h.title)}
        lines={[
          PORTAL.classLesson(h.audience, h.lesson),
          PORTAL.submittedOf(h.submitted, h.recipients),
          PORTAL.percentDone(sharePercent(h.submitted, h.recipients) ?? 0),
        ]}
        selected={isSelected("homework", h.id)}
        onSelect={() => onSelect({ kind: "homework", id: h.id })}
      />
    );
  };

  return (
    <ol className="grid gap-2 lg:grid-cols-7">
      {days.map((day, i) => (
        <li
          key={day}
          aria-current={day === today ? "date" : undefined}
          className="day flex min-w-0 flex-col gap-2 p-2 lg:min-h-56"
        >
          <div className="flex items-center gap-1 pl-1">
            <span className="whitespace-nowrap font-bold">{PORTAL.weekdays[i]}</span>
            <span className="ml-auto text-sm">{dayMonth(day)}</span>
            <button
              type="button"
              aria-label={PORTAL.addSessionOn(dayMonth(day))}
              title={PORTAL.addSessionOn(dayMonth(day))}
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-stripe"
              onClick={() => onAdd(day)}
            >
              <Plus
                aria-hidden
                size={18}
              />
            </button>
          </div>
          {week.sessions.filter((s) => s.teachDate === day).map(sessionCard)}
          {week.homework.filter((h) => dayOf(h.dueAt) === day).map(homeworkCard)}
        </li>
      ))}
    </ol>
  );
}
