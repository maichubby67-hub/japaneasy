import { AppShell } from "@/components/lms/AppShell";
import { requireStudent } from "@/lib/auth";

export default async function HomeworkLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireStudent();
  return (
    <AppShell profile={profile}>{children}</AppShell>
  );
}
