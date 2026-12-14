import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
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
  if (!tokenHash) redirect(ROUTES.login);

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) {
    console.error("verifyOtp failed", { code: error.code, message: error.message });
    redirect(`${ROUTES.login}?${LOGIN_ERROR_PARAM}=${encodeURIComponent(error.code ?? "link")}`);
  }
  // redirect() keeps the session cookies set by verifyOtp on this response.
  redirect(ROUTES.teacher);
}
