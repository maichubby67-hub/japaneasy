import { RoleGate } from "@/components/lms/RoleGate";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate area="student">{children}</RoleGate>;
}
