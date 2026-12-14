import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/** Browser client (teacher PDF upload to Storage). Config is passed from the server. */
export function createBrowserSupabase(url: string, publishableKey: string) {
  return createBrowserClient<Database>(url, publishableKey);
}
