import { Ribbon } from "@/components/Ribbon";
import { LMS } from "@/constants/labels.vi";
import { requireAdmin } from "@/lib/auth";
import { AssignmentForm } from "./AssignmentForm";

export default async function NewAssignmentPage() {
  const { supabase } = await requireAdmin();
  const [{ data: questions }, { data: classes }, { data: students }] = await Promise.all([
    supabase
      .from("questions")
      .select("id, lesson, session, skill, kind, prompt")
      .order("lesson")
      .order("session")
      .order("created_at"),
    supabase.from("classes").select("id, name").order("created_at"),
    supabase.from("profiles").select("id, full_name, email").eq("role", "student").order("full_name"),
  ]);

  return (
    <section className="sticker space-y-4 p-6">
      <Ribbon n={1}>{LMS.newAssignment}</Ribbon>
      <AssignmentForm
        questions={questions ?? []}
        classes={classes ?? []}
        students={(students ?? []).map((s) => ({ id: s.id, name: s.full_name || s.email }))}
      />
    </section>
  );
}
