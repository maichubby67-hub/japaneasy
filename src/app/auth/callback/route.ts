import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_ERROR_PARAM, ROUTES } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";

/**
 * Magic-link landing for the default email template (PKCE code flow). This
 * only works in the same browser that asked for the link; /auth/confirm is
 * the cross-browser alternative.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const target = new URL(ROUTES.login, request.url);
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(ROUTES.teacher, request.url));
    target.searchParams.set(LOGIN_ERROR_PARAM, error.code ?? "link");
  } else {
    // Supabase puts link errors (e.g. otp_expired) in the query string.
    target.searchParams.set(
      LOGIN_ERROR_PARAM,
      request.nextUrl.searchParams.get("error_code") ?? "link",
    );
  }
  return NextResponse.redirect(target);
}
