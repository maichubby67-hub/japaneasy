import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import type { TeacherLink } from "@/domain/teacher-link";
import { getSupabase } from "@/lib/supabase/client";
import { loadViewer } from "@/lib/viewer";

export type TeacherEntry = "ok" | "refused" | "offline";

/** Sign this browser in with the teacher's private link. The browser then stays signed in. */
export async function enterAsTeacher({ email, key }: TeacherLink): Promise<TeacherEntry> {
  const viewer = await loadViewer();
  if (viewer.state === "ok" && viewer.profile.role === "admin") return "ok";
  // Replaces a student's session, e.g. after the teacher tried the student side here.
  const { error } = await getSupabase().auth.signInWithPassword({ email, password: key });
  if (!error) return "ok";
  console.error("teacher link failed", { code: error.code, message: error.message });
  return isAuthRetryableFetchError(error) ? "offline" : "refused";
}
