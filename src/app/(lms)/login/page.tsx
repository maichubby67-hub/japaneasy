"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/lms/Loading";
import { LMS } from "@/constants/labels.vi";
import { LOGIN_ERROR_PARAM } from "@/constants/routes";
import { describeLinkError } from "@/lib/auth-errors";
import { homeFor, viewerQuery } from "@/lib/viewer";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  const router = useRouter();
  const linkError = useSearchParams().get(LOGIN_ERROR_PARAM);
  const { data: viewer } = useQuery(viewerQuery);
  const home = viewer?.state === "ok" ? homeFor(viewer.profile) : null;

  useEffect(() => {
    if (home) router.replace(home);
  }, [router, home]);

  if (!viewer || home) return <Loading />;
  const problem =
    viewer.state === "no_profile"
      ? `${LMS.authErrors.noProfile} (${viewer.detail})`
      : linkError
        ? describeLinkError(linkError)
        : null;

  return (
    <section className="sticker mx-auto max-w-md space-y-3 p-6">
      <h1 className="font-head text-2xl font-bold">{LMS.loginTitle}</h1>
      <p>{LMS.loginIntro}</p>
      <p className="text-sm">{LMS.sameEmailHint}</p>
      {problem && (
        <p
          role="alert"
          className="break-words rounded-2xl border-[3px] border-ink bg-bad p-3"
        >
          {problem}
        </p>
      )}
      <LoginForm />
    </section>
  );
}
