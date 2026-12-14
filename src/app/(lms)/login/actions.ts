"use server";

import { headers } from "next/headers";
import { ROUTES } from "@/constants/routes";
import { LoginSchema, type LoginInput } from "@/domain/schemas";
import { createClient } from "@/lib/supabase/server";

export async function sendMagicLink(input: LoginInput): Promise<{ ok: boolean }> {
  const parsed = LoginSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}${ROUTES.authCallback}`,
      data: parsed.data.fullName ? { full_name: parsed.data.fullName } : undefined,
    },
  });
  return { ok: !error };
}
