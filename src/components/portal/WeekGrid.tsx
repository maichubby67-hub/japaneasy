import { PORTAL, SCHEDULE } from "@/constants/labels.vi";
import { lessonSummary } from "@/data/course-plan";
import { dayOf, deadlineTone, type DeadlineTone } from "@/domain/calendar";
import type { IsoDate } from "@/domain/types";
import type { CalendarReview } from "@/lib/course-schedule";
import type { CalendarHomework, CalendarSession, CalendarWeek } from "@/lib/teacher-calendar";

/** What is open in the panel below the calendar. */
export type Selection =
  | { kind: "session"; id: string }
  | { kind: "review"; id: string }
  | { kind: "homework"; id: string };

export const TONE_BOX: Record<DeadlineTone, string> = {
  due: "bg-[color:var(--event-due)]",
  complete: "bg-[color:var(--event-complete)]",
  overdue: "bg-[color:var(--event-overdue)]",
};
export const TEACHING_BOX = "bg-[color:var(--event-teaching)]";

const LEGEND_BOX = { teaching: TEACHING_BOX, ...TONE_BOX };
const LEGEND_ORDER = ["teaching", "due", "complete", "overdue"] as const;

/** Decorations only: the same facts are in the text and the accessible name. */
export const TONE_STICKER: Record<DeadlineTone, string> = {
  due: "sticker-lavender",
  complete: "sticker-star",
  overdue: "sticker-lavender",
};
export function sessionSticker(level: string, sessionNo: number) {
  if (sessionNo !== 1) return "sticker-blueberry";
  return level === "N4" ? "sticker-sakura" : "sticker-mint";
}

export function WeekLegend({ labels = PORTAL.legend }: { labels?: Record<keyof typeof PORTAL.legend, string> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {LEGEND_ORDER.map((kind) => (
        <span
          key={kind}
          className="flex items-center gap-1.5"
        >
          <span
            aria-hidden
            className={`size-3 rounded ${LEGEND_BOX[kind]}`}
          />
          {labels[kind]}
        </span>
      ))}
    </div>
  );
}

export function EventCard({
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
  /** Left out when a tap leads to another page. */
  selected?: boolean;
  /** Left out when there is nothing to open. */
  onSelect?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={!onSelect}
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

/** What a teaching session is about: the lesson's grammar in short, then the kind of session. */
export function SessionTopic({ lesson, sessionNo, content }: { lesson: number; sessionNo: number; content: string }) {
  return (
    <>
      <span className="block break-words">{lessonSummary(lesson)}</span>
      <span className="block text-xs text-muted">{PORTAL.sessionTopic(sessionNo, content)}</span>
    </>
  );
}

/** A review or an exam; the teacher sees the level too, a student has only one. */
export function ReviewCard({
  review,
  level,
  selected,
  onSelect,
}: {
  review: CalendarReview;
  level?: string;
  selected?: boolean;
  onSelect?: () => void;
}) {
  return (
    <EventCard
      box={TEACHING_BOX}
      sticker="sticker-star"
      title={[level, SCHEDULE.reviewKind[review.kind]].filter(Boolean).join(" · ")}
      selected={selected}
      onSelect={onSelect}
    >
      <span className="block">{SCHEDULE.lessons(review.firstLesson, review.lastLesson)}</span>
    </EventCard>
  );
}

/** The seven day columns; `children` fills one day. */
export function WeekBoard({
  days,
  today,
  children,
}: {
  days: IsoDate[];
  today: IsoDate;
  children: (day: IsoDate) => React.ReactNode;
}) {
  return (
    <ol className="planner-board grid flex-1 lg:grid-cols-7">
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
          {children(day)}
        </li>
      ))}
    </ol>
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
      sticker={sessionSticker(s.level, s.sessionNo)}
      title={PORTAL.lessonOf(s.level, s.lesson)}
      selected={isSelected("session", s.id)}
      onSelect={() => onSelect({ kind: "session", id: s.id })}
    >
      <SessionTopic
        lesson={s.lesson}
        sessionNo={s.sessionNo}
        content={s.content}
      />
    </EventCard>
  );
  // Smaller than a teaching session, right below it.
  const homeworkCard = (h: CalendarHomework) => {
    const tone = deadlineTone(h, now);
    return (
      <button
        key={h.id}
        type="button"
        aria-pressed={isSelected("homework", h.id)}
        aria-label={PORTAL.deadlineCard(h.title, h.submitted, h.recipients, PORTAL.legend[tone])}
        className={`event planner-hand w-full px-2 py-1 text-left text-xs leading-snug ${TONE_BOX[tone]}`}
        onClick={() => onSelect({ kind: "homework", id: h.id })}
      >
        <span className="block break-words">{h.title}</span>
        <span className="flex justify-between gap-2 font-bold">
          <span className="min-w-0 truncate">{h.levels || h.audience}</span>
          <span>{PORTAL.submittedOf(h.submitted, h.recipients)}</span>
        </span>
      </button>
    );
  };

  return (
    <WeekBoard
      days={days}
      today={today}
    >
      {(day) => (
        <>
          {week.sessions.filter((s) => s.teachDate === day).map(sessionCard)}
          {week.reviews
            .filter((r) => r.teachDate === day)
            .map((r) => (
              <ReviewCard
                key={r.id}
                review={r}
                level={r.level}
                selected={isSelected("review", r.id)}
                onSelect={() => onSelect({ kind: "review", id: r.id })}
              />
            ))}
          {week.homework.filter((h) => dayOf(h.dueAt) === day).map(homeworkCard)}
        </>
      )}
    </WeekBoard>
  );
}
