"use client";

import { ArrowLeft, GraduationCap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { EXAM, LMS } from "@/constants/labels.vi";
import { navState, STUDENT_LINKS, TEACHER_LINKS } from "@/lib/nav";
import type { Profile } from "@/lib/viewer";
import { StudentStatus } from "../student/StudentStatus";
import { AvatarPicker } from "./AvatarPicker";
import { SignOutButton, UserMenu } from "./UserMenu";


/**
 * Phone (< md): back or logo · page title · menu.
 * iPad portrait (md): logo · nav pills · menu.
 * Laptop (xl): logo · nav pills · name + sign out, on the same plain band as /de-thi.
 */
export function ShellHeader({ profile }: { profile: Profile }) {
  const isTeacher = profile.role === "admin";
  const displayName = profile.full_name || profile.email;
  const pathname = usePathname();
  const links = isTeacher ? TEACHER_LINKS : STUDENT_LINKS;
  const { active, backHref } = navState(links, pathname);

  const logo = isTeacher ? <GraduationCap aria-hidden /> : <AvatarPicker profile={profile} />;

  return (
    <header className={`sticker top-band sticky top-2 z-30 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 md:grid-cols-[auto_minmax(0,1fr)_auto] ${isTeacher ? "" : "min-[90rem]:grid-cols-[auto_auto_minmax(0,1fr)_auto]"} md:gap-4 md:px-5 md:py-3`}>
      <div className="justify-self-start">
        {backHref ? (
          <Link
            href={backHref}
            aria-label={LMS.back}
            title={LMS.back}
            className="pill bg-surface px-3 md:hidden"
          >
            <ArrowLeft aria-hidden />
          </Link>
        ) : (
          <span className="md:hidden">{logo}</span>
        )}
        <span className="hidden items-center gap-2 font-head text-fluid-h2 font-bold md:flex">
          {logo}
          {EXAM.appName}
        </span>
      </div>

      <span className="truncate text-center font-head text-fluid-h2 font-bold md:hidden">
        {active?.label ?? EXAM.appName}
      </span>
      <nav
        aria-label={LMS.mainNav}
        className="hidden min-w-0 gap-2 overflow-x-auto md:flex"
      >
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active?.href === l.href ? "page" : undefined}
            className={`pill shrink-0 whitespace-nowrap text-sm ${active?.href === l.href ? "bg-primary" : "bg-surface"}`}
          >
            {l.label}
          </Link>
        ))}
      </nav>

      {/* A row of its own until the bar is wide enough; on a homework page only when it fits. */}
      {!isTeacher && (
        <div
          className={`max-[90rem]:order-last max-[90rem]:col-span-full ${backHref ? "max-[90rem]:hidden" : ""}`}
        >
          <StudentStatus profile={profile} />
        </div>
      )}

      <div className="flex items-center justify-self-end gap-3">
        <div className="hidden items-center gap-3 xl:flex">
          {/* Students always see whose name this browser entered with. */}
          {!isTeacher && <span className="max-w-48 truncate font-head text-fluid-h2 font-bold">{displayName}</span>}
          <SignOutButton />
        </div>
        <div className="xl:hidden">
          <UserMenu
            links={links}
            activeHref={active?.href ?? null}
            displayName={displayName}
          />
        </div>
      </div>
    </header>
  );
}
