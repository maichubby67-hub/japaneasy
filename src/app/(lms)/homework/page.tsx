import Link from "next/link";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { homeworkStatus } from "@/domain/homework";
import { requireStudent } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

const STATUS_STYLE = { done: "bg-good", overdue: "bg-bad", todo: "bg-surface" } as const;
const STATUS_LABEL = { done: LMS.done, overdue: LMS.overdue, todo: LMS.todo } as const;

async function loadHomework() {
  const { supabase, profile } = await requireStudent();
  // RLS returns only published assignments targeted at this student or their class.
  const [{ data: assignments }, { data: attempts }] = await Promise.all([
    supabase.from("assignments").select("id, title, lesson, due_at").order("due_at"),
    supabase.from("attempts").select("assignment_id").eq("student_id", profile.id),
  ]);
  const done = new Set((attempts ?? []).map((a) => a.assignment_id));
  const now = new Date();
  return (assignments ?? []).map((a) => ({
    ...a,
    status: homeworkStatus(a.due_at, done.has(a.id), now),
  }));
}

export default async function HomeworkListPage() {
  const items = await loadHomework();
  return (
    <section className="sticker space-y-4 p-6">
      <h1 className="font-head text-2xl font-bold">{LMS.homeworkTitle}</h1>
      {items.length === 0 && <p>{LMS.homeworkEmpty}</p>}
      <ul className="space-y-3">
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
              <span className="ml-auto text-sm">{LMS.due(formatDateTime(a.due_at))}</span>
              <span className={`rounded-full border-[3px] border-ink px-3 text-sm ${STATUS_STYLE[a.status]}`}>
                {STATUS_LABEL[a.status]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
