"use client";

import { ArrowLeft, GraduationCap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { EXAM, LMS } from "@/constants/labels.vi";
import { navState, STUDENT_LINKS, TEACHER_LINKS } from "@/lib/nav";
import { PalettePicker } from "../exams/PalettePicker";
import { SignOutButton, UserMenu } from "./UserMenu";

interface Props {
  role: "admin" | "student";
  displayName: string;
}

/**
 * Phone (< md): back or logo · page title · menu.
 * iPad portrait (md): logo · nav pills · menu.
 * Laptop (xl): logo · nav pills · palettes + sign out, on the same plain band as /de-thi.
 */
export function ShellHeader({ role, displayName }: Props) {
  const pathname = usePathname();
  const links = role === "admin" ? TEACHER_LINKS : STUDENT_LINKS;
  const { active, backHref } = navState(links, pathname);

  return (
    <header className="sticker top-band sticky top-2 z-30 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-4 md:px-5 md:py-3">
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
          <GraduationCap
            aria-hidden
            className="md:hidden"
          />
        )}
        <span className="hidden items-center gap-2 font-head text-fluid-h2 font-bold md:flex">
          <GraduationCap aria-hidden />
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

      <div className="flex items-center justify-self-end gap-3">
        <div className="hidden items-center gap-3 xl:flex">
          <PalettePicker />
          {/* Students always see whose name this browser entered with. */}
          <span
            className={`max-w-40 truncate rounded-full bg-surface/80 px-3 py-1 text-sm font-bold ${role === "student" ? "" : "hidden 2xl:inline"}`}
          >
            {displayName}
          </span>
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
