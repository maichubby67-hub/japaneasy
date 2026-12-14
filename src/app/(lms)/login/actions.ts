"use server";

import { headers } from "next/headers";
import { LMS } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { LoginSchema, type LoginInput } from "@/domain/schemas";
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
