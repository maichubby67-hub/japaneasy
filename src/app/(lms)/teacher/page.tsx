import Link from "next/link";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { requireAdmin } from "@/lib/auth";

const CARDS = [
  { href: ROUTES.teacherClasses, label: LMS.nav.classes },
  { href: ROUTES.teacherImports, label: LMS.nav.imports },
  { href: ROUTES.teacherAssignments, label: LMS.nav.assignments },
];

export default async function TeacherHubPage() {
  await requireAdmin();
  return (
    <section className="sticker space-y-4 p-6">
      <h1 className="font-head text-2xl font-bold">{LMS.teacherHubTitle}</h1>
      <p>{LMS.teacherHubIntro}</p>
      <div className="flex flex-wrap gap-3">
        {CARDS.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="pill bg-primary"
          >
            {c.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
