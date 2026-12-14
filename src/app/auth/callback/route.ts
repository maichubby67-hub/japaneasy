import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/constants/routes";
import { createClient } from "@/lib/supabase/server";

/** Magic-link landing: exchange the one-time code for a session cookie. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(ROUTES.teacher, request.url));
  }
  return NextResponse.redirect(new URL(ROUTES.login, request.url));
}
