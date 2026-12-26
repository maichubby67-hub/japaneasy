import ExamsLayout from "./de-thi/layout";
import ExamsPage from "./de-thi/page";

/**
 * Home page: the same backend-free exam and homework page as /de-thi (owner's
 * decision). Teachers reach the Supabase portal directly at /login or /teacher.
 */
export default function Home() {
  return (
    <ExamsLayout>
      <ExamsPage />
    </ExamsLayout>
  );
}
