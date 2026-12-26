import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { LIVE } from "@/constants/labels.vi";

interface Props {
  title: string;
  exitHref: string;
  /** Right end of the bar: connection and head count. */
  status?: React.ReactNode;
  /** Fill exactly one screen on laptops and projectors, so the buttons never move. */
  fitScreen?: boolean;
  children: React.ReactNode;
}

/** Full-screen, undecorated frame of the live class: one plain bar, then the question. */
export function LiveStage({ title, exitHref, status, fitScreen = false, children }: Props) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[color:var(--bg)]">
      <div
        className={`flex min-h-full flex-col gap-3 p-3 md:gap-4 md:p-4 ${fitScreen ? "lg:h-full lg:min-h-0" : ""}`}
      >
        <header className="panel top-band flex shrink-0 items-center gap-3 px-3 py-2 md:px-4">
          <Link
            href={exitHref}
            aria-label={LIVE.exit}
            title={LIVE.exit}
            className="pill bg-surface px-3"
          >
            <ArrowLeft
              aria-hidden
              size={18}
            />
          </Link>
          <h1 className="min-w-0 flex-1 truncate font-head text-xl font-bold md:text-2xl">{title}</h1>
          {status}
        </header>
        {children}
      </div>
    </div>
  );
}
