import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";

export interface NavLink {
  href: string;
  label: string;
}

export const TEACHER_LINKS: readonly NavLink[] = [
  { href: ROUTES.teacher, label: LMS.nav.teacher },
  { href: ROUTES.teacherClasses, label: LMS.nav.classes },
  { href: ROUTES.teacherImports, label: LMS.nav.imports },
  { href: ROUTES.teacherAssignments, label: LMS.nav.assignments },
];
export const STUDENT_LINKS: readonly NavLink[] = [{ href: ROUTES.homework, label: LMS.nav.homework }];

function isUnder(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Where the user is in the top-level nav: the active section (longest matching
 * link) and, on a sub page, the section root to go back to.
 */
export function navState(links: readonly NavLink[], currentPath: string) {
  // Exported pages live at "/teacher/"; the links are written as "/teacher".
  const pathname = currentPath.replace(/\/$/u, "");
  const active = links
    .filter((l) => isUnder(pathname, l.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return {
    active: active ?? null,
    backHref: active && pathname !== active.href ? active.href : null,
  };
}
