import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { LOGIN_ERROR_PARAM, ROUTES } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";

/**
 * Magic-link landing using a token hash (email template:
 * {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email).
 * Unlike the PKCE code flow, it works even when the link is opened in a
 * different browser or app than the one that requested it.
 */
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = (request.nextUrl.searchParams.get("type") ?? "email") as EmailOtpType;
  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(ROUTES.teacher, request.url));
    const target = new URL(ROUTES.login, request.url);
    target.searchParams.set(LOGIN_ERROR_PARAM, error.code ?? "link");
    return NextResponse.redirect(target);
  }
  return NextResponse.redirect(new URL(ROUTES.login, request.url));
}
