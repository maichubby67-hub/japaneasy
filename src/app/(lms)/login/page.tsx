import { redirect } from "next/navigation";
import { LMS } from "@/constants/labels.vi";
import { LOGIN_ERROR_PARAM } from "@/constants/routes";
import { homeFor, loadViewer } from "@/lib/auth";
import { describeLinkError } from "@/lib/auth-errors";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await loadViewer();
  if (viewer.state === "ok") redirect(homeFor(viewer.profile));
  const linkError = (await searchParams)[LOGIN_ERROR_PARAM];
  const problem =
    viewer.state === "no_profile"
      ? `${LMS.authErrors.noProfile} (${viewer.detail})`
      : typeof linkError === "string"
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
