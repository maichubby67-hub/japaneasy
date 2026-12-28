"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { inputClass } from "@/components/lms/fields";
import { LMS, PORTAL, SCHEDULE } from "@/constants/labels.vi";
import type { IsoDate } from "@/domain/types";
import { deleteReview, moveReview, type CalendarReview } from "@/lib/course-schedule";
import { useTwoTaps } from "@/lib/use-two-taps";

interface Props {
  review: CalendarReview;
  className: string;
  onMoved: (day: IsoDate) => void;
  onRemoved: () => void;
}

/** One review or exam: change its day or take it off the calendar. */
export function ReviewPanel({ review, className, onMoved, onRemoved }: Props) {
  const [day, setDay] = useState(review.teachDate);
  const [failed, setFailed] = useState(false);

  async function move() {
    if (await moveReview(review.id, day)) onMoved(day);
    else setFailed(true);
  }

  async function remove() {
    if (await deleteReview(review.id)) onRemoved();
    else setFailed(true);
  }
  const { asking, ...removeButton } = useTwoTaps(() => void remove());

  return (
    <section className="panel space-y-4 p-5">
      <h2 className="font-head text-fluid-h2">
        {`${className} · ${SCHEDULE.review(review.kind, review.firstLesson, review.lastLesson)}`}
      </h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1">
          <span className="font-bold">{PORTAL.date}</span>
          <input
            type="date"
            value={day}
            className={inputClass}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="pill bg-primary"
          disabled={!day || day === review.teachDate}
          onClick={() => void move()}
        >
          {LMS.save}
        </button>
        <button
          type="button"
          className={`pill ${asking ? "bg-bad" : "bg-surface"}`}
          {...removeButton}
        >
          <Trash2
            aria-hidden
            size={16}
          />
          {asking ? PORTAL.removeConfirm : PORTAL.remove}
        </button>
      </div>
      {failed && <p role="alert">{LMS.errorGeneric}</p>}
    </section>
  );
}
