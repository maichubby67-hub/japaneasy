import Link from "next/link";
import { L, LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import type { Profile } from "@/lib/auth";

const TEACHER_LINKS = [
  { href: ROUTES.teacher, label: LMS.nav.teacher },
  { href: ROUTES.teacherClasses, label: LMS.nav.classes },
  { href: ROUTES.teacherImports, label: LMS.nav.imports },
  { href: ROUTES.teacherAssignments, label: LMS.nav.assignments },
];
const STUDENT_LINKS = [{ href: ROUTES.homework, label: LMS.nav.homework }];

export function LmsHeader({ profile }: { profile: Profile }) {
  const links = profile.role === "admin" ? TEACHER_LINKS : STUDENT_LINKS;
  return (
    <header className="sticker flex flex-wrap items-center gap-3 px-5 py-3">
      <span className="font-head text-xl font-bold">{L.appName}</span>
      <nav className="flex flex-wrap gap-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="pill bg-surface text-sm"
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <span className="ml-auto text-sm font-bold">{profile.full_name || profile.email}</span>
      <form
        action={ROUTES.signOut}
        method="post"
      >
        <button
          type="submit"
          className="pill bg-accent text-sm"
        >
          {LMS.signOut}
        </button>
      </form>
    </header>
  );
}
