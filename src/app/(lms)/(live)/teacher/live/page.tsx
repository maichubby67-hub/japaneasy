"use client";

import { LiveControl } from "@/components/live/LiveControl";
import { LiveSetup } from "@/components/live/LiveSetup";
import { RoleGate } from "@/components/lms/RoleGate";
import { useOptionalIdParam } from "@/lib/use-id-param";

/** The live class on the projector: pick the exercises, then run the class. */
export default function TeacherLivePage() {
  const sessionId = useOptionalIdParam();
  return (
    <RoleGate
      area="teacher"
      bare
    >
      {sessionId ? (
        <LiveControl
          key={sessionId}
          sessionId={sessionId}
        />
      ) : (
        <LiveSetup />
      )}
    </RoleGate>
  );
}
