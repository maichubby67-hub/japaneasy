import { RoleGate } from "@/components/lms/RoleGate";

export default function HomeworkLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate area="student">{children}</RoleGate>;
}
