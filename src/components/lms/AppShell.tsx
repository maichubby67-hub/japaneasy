import { STUDENT_LINKS, TEACHER_LINKS } from "@/lib/nav";
import type { Profile } from "@/lib/viewer";
import { PaletteButton } from "../exams/PaletteButton";
import { LiveBanner } from "../live/LiveBanner";
import { RewardPopups } from "../student/RewardPopups";
import { Friends } from "./Friends";
import { ShellHeader } from "./ShellHeader";

/**
 * Shared frame for signed-in LMS pages: a sticky 3-zone top bar
 * (logo · navigation · user) above the page content.
 */
export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const links = profile.role === "admin" ? TEACHER_LINKS : STUDENT_LINKS;
  return (
    <>
      <ShellHeader profile={profile} />
      <Friends
        edge="top"
        links={links}
      />
      {profile.role === "student" && <LiveBanner />}
      {children}
      <Friends
        edge="bottom"
        links={links}
      />
      <PaletteButton />
      {profile.role === "student" && <RewardPopups />}
    </>
  );
}
