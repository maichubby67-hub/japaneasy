// Public Supabase settings, inlined at build time (see .github/workflows). Until they are
// set, the real (non-prototype) pages show a "not configured" notice.

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

/**
 * Accept the Project URL however it was pasted: trims spaces, a trailing
 * slash and an accidental "/rest/v1" (the API URL shown next to it).
 */
export function normalizeSupabaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/u, "").replace(/\/rest\/v1$/u, "");
}

export function getSupabaseConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();
  return url && publishableKey ? { url: normalizeSupabaseUrl(url), publishableKey } : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
