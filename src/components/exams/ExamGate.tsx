"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROUTES } from "@/constants/routes";
import type { ExamResult } from "@/domain/exams";
import { adoptUsername, useExamStore } from "@/lib/exam-store";
import { viewerQuery } from "@/lib/viewer";
import { AppShell } from "../lms/AppShell";
import { Loading } from "../lms/Loading";

/**
 * Practice pages for anyone signed in, the teacher included; others go to the
 * class entry. Results stay in this browser, kept apart by profile.
 */
export function ExamGate({
  children,
}: {
  children: (state: { username: string; results: ExamResult[] }) => React.ReactNode;
}) {
  const router = useRouter();
  const { data: viewer } = useQuery(viewerQuery);
  const store = useExamStore();
  const profile = viewer?.state === "ok" ? viewer.profile : null;
  const signedOut = viewer !== undefined && !profile;
  const oldUsername = store?.username ?? null;

  useEffect(() => {
    if (signedOut) router.replace(ROUTES.entry);
  }, [router, signedOut]);

  useEffect(() => {
    if (profile?.role === "student" && oldUsername) adoptUsername(oldUsername, profile.id);
  }, [profile, oldUsername]);

  if (!profile || !store || (profile.role === "student" && oldUsername)) return <Loading />;
  return <AppShell profile={profile}>{children({ username: profile.id, results: store.results })}</AppShell>;
}
