import { LmsHeader } from "@/components/lms/LmsHeader";
import { requireStudent } from "@/lib/auth";

export default async function HomeworkLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireStudent();
  return (
    <>
      <LmsHeader profile={profile} />
      {children}
    </>
  );
}
