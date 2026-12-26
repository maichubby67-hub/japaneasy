"use client";

import type { EmailOtpType } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Loading } from "@/components/lms/Loading";
import { LOGIN_ERROR_PARAM, ROUTES } from "@/constants/routes";
import { getSupabase } from "@/lib/supabase/client";

/**
 * Landing for a custom email template with a token hash:
 * {{ .SiteURL }}/auth/confirm/?token_hash={{ .TokenHash }}&type=email
 */
export default function AuthConfirmPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const tokenHash = params.get("token_hash");
  const type = (params.get("type") ?? "email") as EmailOtpType;
  // A token works once; React may run the effect twice in development.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function confirm() {
      if (!tokenHash) return router.replace(ROUTES.login);
      const { error } = await getSupabase().auth.verifyOtp({ token_hash: tokenHash, type });
      await queryClient.resetQueries();
      if (!error) return router.replace(ROUTES.teacher);
      console.error("verifyOtp failed", { code: error.code, message: error.message });
      router.replace(`${ROUTES.login}?${LOGIN_ERROR_PARAM}=${encodeURIComponent(error.code ?? "link")}`);
    }
    void confirm();
  }, [queryClient, router, tokenHash, type]);

  return <Loading />;
}
