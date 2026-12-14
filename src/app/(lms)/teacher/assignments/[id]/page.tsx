import { Eye } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Ribbon } from "@/components/Ribbon";
import { inputClass } from "@/components/lms/fields";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { assignmentRecipients } from "@/domain/homework";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { overrideScore } from "../actions";

export default async function AssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: assignment } = await supabase.from("assignments").select("*").eq("id", id).maybeSingle();
  if (!assignment) notFound();

  const [{ data: targets }, { data: attempts }, { data: students }] = await Promise.all([
    supabase.from("assignment_targets").select("class_id, student_id").eq("assignment_id", id),
    supabase.from("attempts").select("*").eq("assignment_id", id),
    supabase.from("profiles").select("id, full_name, email, class_id").eq("role", "student").order("full_name"),
  ]);
  const byStudent = new Map((attempts ?? []).map((a) => [a.student_id, a]));
  const recipients = assignmentRecipients(targets ?? [], students ?? []);

  return (
    <section className="sticker space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Ribbon n={1}>{assignment.title}</Ribbon>
        <Link
          href={ROUTES.teacherAssignmentPreview(assignment.id)}
          className="pill ml-auto bg-primary"
        >
          <Eye aria-hidden />
          {LMS.previewAsStudent}
        </Link>
      </div>
      <p className="font-bold">
        {`${LMS.lessonLabel(assignment.lesson)} · ${LMS.due(formatDateTime(assignment.due_at))} · ${LMS.colSubmitted}: ${LMS.submittedCount(byStudent.size, recipients.length)}`}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr>
              <th className="py-2">{LMS.colName}</th>
              <th className="py-2">{LMS.colSubmitted}</th>
              <th className="py-2">{LMS.colScore}</th>
              <th className="py-2">{LMS.colOverride}</th>
            </tr>
          </thead>
          <tbody>
            {recipients.map((s) => {
              const attempt = byStudent.get(s.id);
              return (
                <tr
                  key={s.id}
                  className="border-t-2 border-ink"
                >
                  <td className="py-2 font-bold">{s.full_name || s.email}</td>
                  <td className="py-2">{attempt ? formatDateTime(attempt.submitted_at) : LMS.notSubmitted}</td>
                  <td className="py-2">{attempt ? LMS.score(attempt.score, attempt.max_score) : "–"}</td>
                  <td className="py-2">
                    {attempt && (
                      <form
                        action={overrideScore}
                        className="flex gap-2"
                      >
                        <input
                          type="hidden"
                          name="attemptId"
                          value={attempt.id}
                        />
                        <input
                          type="number"
                          name="score"
                          min={0}
                          max={attempt.max_score}
                          defaultValue={attempt.override_score ?? ""}
                          title={LMS.overrideHint}
                          aria-label={LMS.colOverride}
                          className={`${inputClass} w-24`}
                        />
                        <button
                          type="submit"
                          className="pill bg-surface text-sm"
                        >
                          {LMS.save}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
