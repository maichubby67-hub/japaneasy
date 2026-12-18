import { AppShell } from "@/components/lms/AppShell";
import { requireAdmin } from "@/lib/auth";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();
  return (
    <AppShell profile={profile}>{children}</AppShell>
  );
}
