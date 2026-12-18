"use client";

import { ArrowLeft, GraduationCap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { L, LMS } from "@/constants/labels.vi";
import { navState, STUDENT_LINKS, TEACHER_LINKS } from "@/lib/nav";
import { SignOutButton, UserMenu } from "./UserMenu";

interface Props {
  role: "admin" | "student";
  displayName: string;
}

/**
 * Phone (< md): back or logo · page title · menu.
 * iPad portrait (md): logo · nav pills · menu.
 * iPad landscape and laptop (lg+): logo · nav pills · name + sign out, symmetric columns.
 */
export function ShellHeader({ role, displayName }: Props) {
  const pathname = usePathname();
  const links = role === "admin" ? TEACHER_LINKS : STUDENT_LINKS;
  const { active, backHref } = navState(links, pathname);

  return (
    <header className="sticker sticky top-2 z-30 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-3 md:px-5 md:py-3 lg:grid-cols-[1fr_auto_1fr]">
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
          {L.appName}
        </span>
      </div>

      <span className="truncate text-center font-head text-fluid-h2 font-bold md:hidden">
        {active?.label ?? L.appName}
      </span>
      <nav
        aria-label={LMS.mainNav}
        className="hidden min-w-0 justify-center gap-2 overflow-x-auto md:flex"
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
        <span className="hidden max-w-24 truncate text-sm font-bold xl:inline">{displayName}</span>
        <div className="hidden lg:block">
          <SignOutButton />
        </div>
        <div className="lg:hidden">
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
