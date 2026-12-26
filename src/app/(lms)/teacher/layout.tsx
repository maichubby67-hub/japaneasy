import { RoleGate } from "@/components/lms/RoleGate";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate area="teacher">{children}</RoleGate>;
}
