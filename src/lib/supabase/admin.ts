import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";
import type { Database } from "./database.types";

/**
 * Service-role client: bypasses RLS. Server-only, used to read answer
 * snapshots and write graded attempts. Never import from client code.
 */
export function createAdminClient() {
  const config = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !serviceKey) throw new Error("Supabase service key is not configured");
  return createClient<Database>(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
