import { Suspense } from "react";
import { PaletteRoot } from "@/components/exams/PaletteRoot";
import { Loading } from "@/components/lms/Loading";
import { QueryProvider } from "@/components/lms/QueryProvider";
import { CONTAINER, PAGE_PADDING } from "@/constants/layout";

/** Practice pages: login is a username kept in this browser; only uploaded lessons come from the server. */
export default function ExamsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PaletteRoot>
      <div className={`mx-auto w-full space-y-5 py-5 ${CONTAINER.fluid} ${PAGE_PADDING}`}>
        <QueryProvider>
          {/* A lesson's page reads its number from the URL, which is unknown at build time. */}
          <Suspense fallback={<Loading />}>{children}</Suspense>
        </QueryProvider>
      </div>
    </PaletteRoot>
  );
}
