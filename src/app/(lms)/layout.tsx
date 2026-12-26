import { Suspense } from "react";
import { PaletteRoot } from "@/components/exams/PaletteRoot";
import { Loading } from "@/components/lms/Loading";
import { QueryProvider } from "@/components/lms/QueryProvider";
import { LMS } from "@/constants/labels.vi";
import { CONTAINER, PAGE_PADDING } from "@/constants/layout";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** Signed-in pages share the look and the palettes of the /de-thi pages. */
export default function LmsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PaletteRoot>
      <div className={`mx-auto w-full space-y-5 py-5 ${CONTAINER.fluid} ${PAGE_PADDING}`}>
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
    </PaletteRoot>
  );
}
