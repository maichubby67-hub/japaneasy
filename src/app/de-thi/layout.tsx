import { CONTAINER, PAGE_PADDING } from "@/constants/layout";

/** V1 exam pages: no backend, login is a username kept in this browser. */
export default function ExamsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="stripes safe-area min-h-dvh">
      <div className={`mx-auto w-full space-y-6 py-6 ${CONTAINER.reading} ${PAGE_PADDING}`}>
        {children}
      </div>
    </div>
  );
}
