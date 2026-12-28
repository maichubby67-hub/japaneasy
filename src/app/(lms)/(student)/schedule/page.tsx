"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { MaterialLinks } from "@/components/portal/MaterialLinks";
import {
  EventCard,
  ReviewCard,
  sessionSticker,
  SessionTopic,
  TEACHING_BOX,
  TONE_BOX,
  TONE_STICKER,
  WeekBoard,
  WeekLegend,
} from "@/components/portal/WeekGrid";
import { WeekPlanner } from "@/components/portal/WeekPlanner";
import { LMS, STUDENT } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { dayMonth, dayOf, weekOf, type DeadlineTone } from "@/domain/calendar";
import type { HomeworkStatus } from "@/domain/homework";
import type { IsoDate } from "@/domain/types";
import { loadReviews } from "@/lib/course-schedule";
import { courseQuery } from "@/lib/student-course";
import { homeworkQuery } from "@/lib/student-homework";
import { useProfile } from "@/lib/viewer";

const TONE_OF: Record<HomeworkStatus, DeadlineTone> = { done: "complete", overdue: "overdue", todo: "due" };

/** The class calendar of a student: lessons and their own deadlines. */
export default function SchedulePage() {
  const profile = useProfile();
  const router = useRouter();
  const today = dayOf(new Date());
  const [anchor, setAnchor] = useState<IsoDate>(today);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: course } = useQuery(courseQuery(profile.class_id, today));
  const days = weekOf(anchor);
  const { data: reviews = [] } = useQuery({
    queryKey: ["calendar", "reviews", days[0]],
    queryFn: () => loadReviews(days[0], days[days.length - 1]),
  });
  const { data: homework } = useQuery(homeworkQuery(profile.id));
  if (course === undefined || !homework) return <Loading />;

  const sessions = course?.sessions ?? [];
  const open = sessions.find((s) => s.id === openId);

  function showWeekOf(day: IsoDate) {
    setAnchor(day);
    setOpenId(null);
  }

  return (
    <>
      <WeekPlanner
        days={days}
        today={today}
        onShowWeekOf={showWeekOf}
        footer={<WeekLegend labels={STUDENT.legend} />}
      >
        <WeekBoard
          days={days}
          today={today}
        >
          {(day) => (
            <>
              {sessions
                .filter((s) => s.teachDate === day)
                .map((s) => (
                  <EventCard
                    key={s.id}
                    box={TEACHING_BOX}
                    sticker={sessionSticker(course?.level ?? "", s.sessionNo)}
                    title={LMS.lessonLabel(s.lesson)}
                    selected={s.id === openId}
                    onSelect={() => setOpenId(s.id === openId ? null : s.id)}
                  >
                    <SessionTopic
                      lesson={s.lesson}
                      sessionNo={s.sessionNo}
                      content={s.content}
                    />
                  </EventCard>
                ))}
              {reviews
                .filter((r) => r.teachDate === day)
                .map((r) => (
                  <ReviewCard
                    key={r.id}
                    review={r}
                  />
                ))}
              {homework
                .filter((h) => dayOf(h.due_at) === day)
                .map((h) => (
                  <EventCard
                    key={h.id}
                    box={TONE_BOX[TONE_OF[h.status]]}
                    sticker={TONE_STICKER[TONE_OF[h.status]]}
                    title={h.title}
                    onSelect={() => router.push(ROUTES.homeworkItem(h.id))}
                  >
                    <span className="block">{STUDENT.legend[TONE_OF[h.status]]}</span>
                  </EventCard>
                ))}
            </>
          )}
        </WeekBoard>
      </WeekPlanner>
      {open && (
        <section className="panel space-y-3 p-5">
          <span className="chip bg-[color:var(--event-teaching)]">
            {STUDENT.sessionOn(open.sessionNo, dayMonth(open.teachDate))}
          </span>
          <h2 className="font-head text-fluid-h2">{LMS.lessonLabel(open.lesson)}</h2>
          {open.content && <p className="whitespace-pre-line">{open.content}</p>}
          {open.materials.length > 0 ? <MaterialLinks materials={open.materials} /> : <p>{STUDENT.materialsEmpty}</p>}
        </section>
      )}
    </>
  );
}
