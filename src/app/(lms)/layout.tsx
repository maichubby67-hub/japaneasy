import { Suspense } from "react";
import { Loading } from "@/components/lms/Loading";
import { QueryProvider } from "@/components/lms/QueryProvider";
import { LMS } from "@/constants/labels.vi";
import { CONTAINER, PAGE_PADDING } from "@/constants/layout";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LmsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="stripes safe-area min-h-dvh">
      <div className={`mx-auto w-full space-y-6 py-6 ${CONTAINER.dashboard} ${PAGE_PADDING}`}>
        {isSupabaseConfigured() ? (
          <QueryProvider>
            {/* Detail pages read their id from the URL, which is unknown at build time. */}
            <Suspense fallback={<Loading />}>{children}</Suspense>
          </QueryProvider>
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
