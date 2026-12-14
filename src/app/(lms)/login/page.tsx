import { redirect } from "next/navigation";
import { LMS } from "@/constants/labels.vi";
import { LOGIN_ERROR_PARAM } from "@/constants/routes";
import { getViewer, homeFor } from "@/lib/auth";
import { describeLinkError } from "@/lib/auth-errors";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await getViewer();
  if (viewer) redirect(homeFor(viewer.profile));
  const linkError = (await searchParams)[LOGIN_ERROR_PARAM];
  return (
    <section className="sticker mx-auto max-w-md space-y-3 p-6">
      <h1 className="font-head text-2xl font-bold">{LMS.loginTitle}</h1>
      <p>{LMS.loginIntro}</p>
      {typeof linkError === "string" && (
        <p
          role="alert"
          className="rounded-2xl border-[3px] border-ink bg-bad p-3"
        >
          {describeLinkError(linkError)}
        </p>
      )}
      <LoginForm />
    </section>
  );
}
