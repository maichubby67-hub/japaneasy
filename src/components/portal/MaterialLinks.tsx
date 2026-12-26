import { ExternalLink, FileText, Link2, Presentation } from "lucide-react";
import type { Tables } from "@/lib/supabase/database.types";

const MATERIAL_ICON = { slide: Presentation, document: FileText, link: Link2 } as const;

/** Links of a teaching session, opened in a new tab. */
export function MaterialLinks({ materials }: { materials: readonly Tables<"session_materials">[] }) {
  return (
    <ul className="space-y-1">
      {materials.map((m) => {
        const Icon = MATERIAL_ICON[m.kind];
        return (
          <li key={m.id}>
            <a
              href={m.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-8 items-center gap-2 underline underline-offset-4"
            >
              <Icon
                aria-hidden
                size={18}
                className="shrink-0"
              />
              {m.title}
              <ExternalLink
                aria-hidden
                size={14}
                className="shrink-0"
              />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
