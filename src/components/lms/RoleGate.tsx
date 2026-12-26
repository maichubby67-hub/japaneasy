"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LOGIN_ERROR_PARAM, ROUTES } from "@/constants/routes";
import { homeFor, viewerQuery, type ViewerState } from "@/lib/viewer";
import { AppShell } from "./AppShell";
import { Loading } from "./Loading";

type Area = "teacher" | "student";

/** Where to send someone who does not belong in this area; null when they do. */
function redirectFor(viewer: ViewerState, area: Area): string | null {
  // Signed out, or the teacher removed this device: pick a name again.
  if (viewer.state !== "ok" && area === "student") return ROUTES.entry;
  if (viewer.state === "signed_out") return ROUTES.login;
  if (viewer.state === "no_profile") return `${ROUTES.login}?${LOGIN_ERROR_PARAM}=no_profile`;
  const isTeacher = viewer.profile.role === "admin";
  return isTeacher === (area === "teacher") ? null : homeFor(viewer.profile);
}

/**
 * Shows a signed-in area to the right role and redirects everyone else. This
 * is navigation only: what each role can read or write is enforced by RLS.
 */
export function RoleGate({
  area,
  bare = false,
  children,
}: {
  area: Area;
  /** Without the top bar and the class mascots, for the live class. */
  bare?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { data: viewer } = useQuery(viewerQuery);
  const target = viewer ? redirectFor(viewer, area) : null;

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  if (viewer?.state !== "ok" || target) return <Loading />;
  if (bare) return children;
  return <AppShell profile={viewer.profile}>{children}</AppShell>;
}
