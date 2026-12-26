"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { ROUTES } from "@/constants/routes";
import type { Tables } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/client";

export type Profile = Tables<"profiles">;

export type ViewerState =
  | { state: "signed_out" }
  /** Signed in, but the profile row could not be read (e.g. missing table grants). */
  | { state: "no_profile"; detail: string }
  | { state: "ok"; profile: Profile };

export async function loadViewer(): Promise<ViewerState> {
  const supabase = getSupabase();
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return { state: "signed_out" };
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (!profile) {
    const detail = error ? `${error.code ?? ""} ${error.message}`.trim() : "no row";
    console.error("profile not readable for signed-in user", { userId, detail });
    return { state: "no_profile", detail };
  }
  return { state: "ok", profile };
}

export const viewerQuery = queryOptions({ queryKey: ["viewer"], queryFn: loadViewer });

/** Profile of the signed-in user. Only call below a RoleGate, which loads it first. */
export function useProfile(): Profile {
  const { data } = useQuery(viewerQuery);
  if (data?.state !== "ok") throw new Error("useProfile must be used inside a RoleGate");
  return data.profile;
}

export function homeFor(profile: Profile): string {
  return profile.role === "admin" ? ROUTES.teacher : ROUTES.homework;
}
