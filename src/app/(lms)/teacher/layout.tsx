import { LmsHeader } from "@/components/lms/LmsHeader";
import { requireAdmin } from "@/lib/auth";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();
  return (
    <>
      <LmsHeader profile={profile} />
      {children}
    </>
  );
}
