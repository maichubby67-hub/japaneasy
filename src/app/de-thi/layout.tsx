import { PaletteRoot } from "@/components/exams/PaletteRoot";
import { CONTAINER, PAGE_PADDING } from "@/constants/layout";

/** V1 exam pages: no backend, login is a username kept in this browser. */
export default function ExamsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PaletteRoot>
      <div className={`mx-auto w-full space-y-5 py-5 ${CONTAINER.fluid} ${PAGE_PADDING}`}>
        {children}
      </div>
    </PaletteRoot>
  );
}
