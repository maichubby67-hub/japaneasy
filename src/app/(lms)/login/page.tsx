import { redirect } from "next/navigation";
import { LMS } from "@/constants/labels.vi";
import { getViewer, homeFor } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const viewer = await getViewer();
  if (viewer) redirect(homeFor(viewer.profile));
  return (
    <section className="sticker mx-auto max-w-md space-y-3 p-6">
      <h1 className="font-head text-2xl font-bold">{LMS.loginTitle}</h1>
      <p>{LMS.loginIntro}</p>
      <LoginForm />
    </section>
  );
}
