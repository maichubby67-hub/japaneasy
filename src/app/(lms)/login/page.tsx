"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loading } from "@/components/lms/Loading";
import { TEACHER_ENTRY } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { parseTeacherLink } from "@/domain/teacher-link";
import { enterAsTeacher, type TeacherEntry } from "@/lib/teacher-access";
import { homeFor, viewerQuery } from "@/lib/viewer";

type LinkState = "none" | "entering" | Exclude<TeacherEntry, "ok">;

/**
 * Signs the browser in when it is opened with the teacher's private link. The
 * link may also be pasted while this page is open, which only changes the hash.
 */
function useTeacherLink(): LinkState {
  const queryClient = useQueryClient();
  const [state, setState] = useState<LinkState>("none");

  useEffect(() => {
    async function tryLink() {
      const link = parseTeacherLink(window.location.hash);
      if (!link) return;
      // The address may be on a projector: take the key out of sight first.
      window.history.replaceState(null, "", window.location.pathname);
      setState("entering");
      const result = await enterAsTeacher(link);
      if (result === "ok") await queryClient.resetQueries();
      setState(result === "ok" ? "none" : result);
    }
    void tryLink();
    const onHashChange = () => void tryLink();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [queryClient]);

  return state;
}

/** The teacher's door. There is nothing to type: a known browser goes straight in, a new one needs the private link. */
export default function LoginPage() {
  const router = useRouter();
  const link = useTeacherLink();
  const { data: viewer } = useQuery(viewerQuery);
  const home = link !== "entering" && viewer?.state === "ok" ? homeFor(viewer.profile) : null;

  useEffect(() => {
    if (home) router.replace(home);
  }, [router, home]);

  if (!viewer || home || link === "entering") return <Loading />;
  const message = viewer.state === "no_profile" ? TEACHER_ENTRY.noProfile(viewer.detail) : TEACHER_ENTRY[link];

  return (
    <section className="panel mx-auto max-w-md space-y-4 p-5 md:p-7">
      <h1 className="font-head text-2xl font-bold">{TEACHER_ENTRY.title}</h1>
      <p
        role={link === "none" ? undefined : "alert"}
        className="break-words"
      >
        {message}
      </p>
      <Link
        href={ROUTES.entry}
        className="pill bg-primary"
      >
        {TEACHER_ENTRY.toStudents}
      </Link>
    </section>
  );
}
