import { LMS } from "@/constants/labels.vi";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function LmsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="stripes min-h-screen px-4 py-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {isSupabaseConfigured() ? (
          children
        ) : (
          <section className="sticker p-6">
            <h1 className="font-head text-2xl font-bold">{LMS.notConfigured}</h1>
            <p className="mt-2">{LMS.notConfiguredBody}</p>
          </section>
        )}
      </div>
    </div>
  );
}
