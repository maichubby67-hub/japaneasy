import { StudentLive } from "@/components/live/StudentLive";
import { RoleGate } from "@/components/lms/RoleGate";

export default function LivePage() {
  return (
    <RoleGate
      area="student"
      bare
    >
      <StudentLive />
    </RoleGate>
  );
}
