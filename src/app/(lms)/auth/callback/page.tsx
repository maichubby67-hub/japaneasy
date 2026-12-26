"use client";

import { isAuthImplicitGrantRedirectError, type AuthError } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/lms/Loading";
import { LOGIN_ERROR_PARAM, ROUTES } from "@/constants/routes";
import { getSupabase } from "@/lib/supabase/client";

const UNKNOWN_FAILURE = "link";

function failureCode(error: AuthError | null): string {
  if (!error) return UNKNOWN_FAILURE;
  const code = isAuthImplicitGrantRedirectError(error) ? error.details?.code : error.code;
  return code ?? UNKNOWN_FAILURE;
}

/** Where the link in the sign-in email lands. The client reads the session from the URL when it starts. */
export default function AuthCallbackPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    async function finish() {
      const { auth } = getSupabase();
      const { error } = await auth.initialize();
      const { data } = await auth.getSession();
      await queryClient.resetQueries();
      // The teacher area sends students on to their own page.
      if (data.session && !error) return router.replace(ROUTES.teacher);
      router.replace(`${ROUTES.login}?${LOGIN_ERROR_PARAM}=${encodeURIComponent(failureCode(error))}`);
    }
    void finish();
  }, [queryClient, router]);

  return <Loading />;
}
