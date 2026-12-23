import { CONTAINER, PAGE_PADDING } from "@/constants/layout";

/** V1 exam pages: no backend, login is a username kept in this browser. */
export default function ExamsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-theme="hoa"
      className="hoa safe-area min-h-dvh"
    >
      <div className={`mx-auto w-full space-y-5 py-5 ${CONTAINER.fluid} ${PAGE_PADDING}`}>
        {children}
      </div>
    </div>
  );
}
