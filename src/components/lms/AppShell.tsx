import type { Profile } from "@/lib/viewer";
import { ShellHeader } from "./ShellHeader";

/**
 * Shared frame for signed-in LMS pages: a sticky 3-zone top bar
 * (logo · navigation · user) above the page content.
 */
export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <>
      <ShellHeader
        role={profile.role === "admin" ? "admin" : "student"}
        displayName={profile.full_name || profile.email}
      />
      {children}
    </>
  );
}
