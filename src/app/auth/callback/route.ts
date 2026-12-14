import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { LOGIN_ERROR_PARAM, ROUTES } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";

/**
 * Magic-link landing for the default email template (PKCE code flow). This
 * only works in the same browser that asked for the link; /auth/confirm is
 * the cross-browser alternative.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  // Supabase puts link errors (e.g. otp_expired) in the query string.
  let failure = params.get("error_code") ?? "link";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(ROUTES.teacher);
    console.error("exchangeCodeForSession failed", { code: error.code, message: error.message });
    failure = error.code ?? "link";
  }
  redirect(`${ROUTES.login}?${LOGIN_ERROR_PARAM}=${encodeURIComponent(failure)}`);
}
