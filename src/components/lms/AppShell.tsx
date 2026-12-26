import type { Profile } from "@/lib/viewer";
import { Friends } from "./Friends";
import { ShellHeader } from "./ShellHeader";

/**
 * Shared frame for signed-in LMS pages: a sticky 3-zone top bar
 * (logo · navigation · user) above the page content.
 */
export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const isTeacher = profile.role === "admin";
  return (
    <>
      <ShellHeader
        role={isTeacher ? "admin" : "student"}
        displayName={profile.full_name || profile.email}
      />
      {isTeacher && <Friends edge="top" />}
      {children}
      {isTeacher && <Friends edge="bottom" />}
    </>
  );
}
