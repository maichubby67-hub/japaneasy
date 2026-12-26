import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";
import type { Database } from "./database.types";

let client: SupabaseClient<Database> | null = null;

/**
 * The browser's one Supabase client, acting as the signed-in user (RLS
 * applies). The session is kept in localStorage. Sign-in links use the
 * implicit flow, so they also work when opened in another browser or app.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (client) return client;
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase is not configured");
  client = createClient<Database>(config.url, config.publishableKey, { auth: { flowType: "implicit" } });
  return client;
}
