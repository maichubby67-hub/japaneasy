import "server-only";
import { redirect } from "next/navigation";
import { LOGIN_ERROR_PARAM, ROUTES } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type Profile = Tables<"profiles">;
type Supabase = Awaited<ReturnType<typeof createClient>>;

export type ViewerState =
  | { state: "signed_out" }
  /** Signed in, but the profile row could not be read (e.g. missing table grants). */
  | { state: "no_profile"; detail: string }
  | { state: "ok"; supabase: Supabase; profile: Profile };

export async function loadViewer(): Promise<ViewerState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { state: "signed_out" };
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (!profile) {
    const detail = error ? `${error.code ?? ""} ${error.message}`.trim() : "no row";
    console.error("profile not readable for signed-in user", { userId, detail });
    return { state: "no_profile", detail };
  }
  return { state: "ok", supabase, profile };
}

/** The signed-in user's profile, or null when signed out or unreadable. */
export async function getViewer() {
  const viewer = await loadViewer();
  return viewer.state === "ok" ? viewer : null;
}

async function requireViewer() {
  const viewer = await loadViewer();
  if (viewer.state === "signed_out") redirect(ROUTES.login);
  if (viewer.state === "no_profile") redirect(`${ROUTES.login}?${LOGIN_ERROR_PARAM}=no_profile`);
  return viewer;
}

export async function requireAdmin() {
  const viewer = await requireViewer();
  if (viewer.profile.role !== "admin") redirect(ROUTES.homework);
  return viewer;
}

export async function requireStudent() {
  const viewer = await requireViewer();
  if (viewer.profile.role === "admin") redirect(ROUTES.teacher);
  return viewer;
}

export function homeFor(profile: Profile): string {
  return profile.role === "admin" ? ROUTES.teacher : ROUTES.homework;
}
