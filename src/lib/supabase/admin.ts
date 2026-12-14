import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";
import type { Database } from "./database.types";

/** Secret key under either name Supabase uses (legacy service_role or new secret key). */
export function getServiceKey(): string | null {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY)?.trim() || null;
}

/**
 * Service-role client: bypasses RLS. Server-only, used to read answer
 * snapshots and write graded attempts. Never import from client code.
 */
export function createAdminClient() {
  const config = getSupabaseConfig();
  const serviceKey = getServiceKey();
  if (!config || !serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set on Vercel");
  return createClient<Database>(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
