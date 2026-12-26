"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Loading } from "@/components/lms/Loading";
import { RewardsLayout } from "@/components/student/RewardsLayout";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { formatDateTime } from "@/lib/format";
import { homeworkQuery } from "@/lib/student-homework";
import { useProfile } from "@/lib/viewer";

const STATUS_STYLE = { done: "bg-good", overdue: "bg-bad", todo: "bg-surface" } as const;
const STATUS_LABEL = { done: LMS.done, overdue: LMS.overdue, todo: LMS.todo } as const;

export default function HomeworkListPage() {
  const profile = useProfile();
  const { data: items } = useQuery(homeworkQuery(profile.id));
  if (!items) return <Loading />;

  return (
    <RewardsLayout profile={profile}>
      <section className="sticker space-y-4 p-6">
        <h1 className="font-head text-2xl font-bold">{LMS.homeworkTitle}</h1>
        {items.length === 0 && <p>{LMS.homeworkEmpty}</p>}
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,34rem),1fr))] gap-3">
          {items.map((a) => (
            <li key={a.id}>
              <Link
                href={ROUTES.homeworkItem(a.id)}
                className="choice flex flex-wrap items-center gap-3"
              >
                <span className="rounded-full border-[3px] border-ink bg-accent px-3 text-sm">
                  {LMS.lessonLabel(a.lesson)}
                </span>
                <span className="font-bold">{a.title}</span>
                <span
                  className={`chip ml-auto ${a.status === "overdue" ? "bg-[color:var(--event-overdue)]" : "bg-[color:var(--event-due)]"}`}
                >
                  {LMS.due(formatDateTime(a.due_at))}
                </span>
                <span className={`rounded-full border-[3px] border-ink px-3 text-sm ${STATUS_STYLE[a.status]}`}>
                  {STATUS_LABEL[a.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </RewardsLayout>
  );
}
