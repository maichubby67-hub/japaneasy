"use server";

import { headers } from "next/headers";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { LoginSchema, VerifyCodeSchema, type LoginInput, type VerifyCodeInput } from "@/domain/schemas";
import { homeFor, loadViewer } from "@/lib/auth";
import { describeAuthError } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/server";

export async function sendMagicLink(input: LoginInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = LoginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: LMS.invalidEmail };
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}${ROUTES.authCallback}`,
      data: parsed.data.fullName ? { full_name: parsed.data.fullName } : undefined,
    },
  });
  if (error) {
    console.error("signInWithOtp failed", { code: error.code, status: error.status, message: error.message });
    return { ok: false, error: describeAuthError(error) };
  }
  return { ok: true };
}

/** Sign in with the code from the email instead of clicking the link. */
export async function verifyLoginCode(
  input: VerifyCodeInput,
): Promise<{ ok: true; next: string } | { ok: false; error: string }> {
  const parsed = VerifyCodeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: LMS.authErrors.codeFormat };
  const supabase = await createClient();
  // "email" covers both sign-in and first sign-up codes on current Supabase;
  // older projects issue first sign-up codes as "signup", so try that next.
  let error = null;
  for (const type of ["email", "signup"] as const) {
    ({ error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.code, type }));
    if (!error) break;
  }
  if (error) {
    console.error("verifyOtp (code) failed", { code: error.code, message: error.message });
    return { ok: false, error: describeAuthError(error) };
  }
  const viewer = await loadViewer();
  return viewer.state === "ok"
    ? { ok: true, next: homeFor(viewer.profile) }
    : { ok: true, next: ROUTES.login };
}
