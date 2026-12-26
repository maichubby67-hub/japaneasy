import { z } from "zod";

/**
 * The teacher's private link: /login/#email=...&key=...
 * Whoever has it is the teacher, so it is never in the code or on a page. The
 * part after # stays in the browser: it is not sent to the web host.
 */
const TeacherLinkSchema = z.object({ email: z.email(), key: z.string().min(1) });
export type TeacherLink = z.infer<typeof TeacherLinkSchema>;

/** Reads the link from location.hash; null when the address is not a teacher link. */
export function parseTeacherLink(hash: string): TeacherLink | null {
  const params = new URLSearchParams(hash.replace(/^#/u, ""));
  return TeacherLinkSchema.safeParse(Object.fromEntries(params)).data ?? null;
}
