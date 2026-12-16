import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { getViewer, homeFor } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

/**
 * Entry point: send each person to their real, database-backed home so they
 * never land on the mock prototype (whose progress is not saved anywhere).
 */
export default async function Home() {
  if (!isSupabaseConfigured()) redirect(ROUTES.prototype);
  const viewer = await getViewer();
  redirect(viewer ? homeFor(viewer.profile) : ROUTES.login);
}
