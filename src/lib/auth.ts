import "server-only";
import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type Profile = Tables<"profiles">;

/** The signed-in user's profile, or null when signed out. */
export async function getViewer() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return profile ? { supabase, profile } : null;
}

export async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer) redirect(ROUTES.login);
  if (viewer.profile.role !== "admin") redirect(ROUTES.homework);
  return viewer;
}

export async function requireStudent() {
  const viewer = await getViewer();
  if (!viewer) redirect(ROUTES.login);
  if (viewer.profile.role === "admin") redirect(ROUTES.teacher);
  return viewer;
}

export function homeFor(profile: Profile): string {
  return profile.role === "admin" ? ROUTES.teacher : ROUTES.homework;
}
