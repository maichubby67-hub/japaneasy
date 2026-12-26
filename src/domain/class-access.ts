import { STUDENT_EMAIL_DOMAIN } from "@/constants/app";

/** Key under which two spellings of one name count as the same student. */
function nameKey(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("vi");
}

/** Names from the teacher's list that the class does not have yet, each once. */
export function newNames(typed: readonly string[], existing: readonly string[]): string[] {
  const seen = new Set(existing.map(nameKey));
  return typed.flatMap((raw) => {
    const name = raw.normalize("NFC").trim().replace(/\s+/gu, " ");
    if (!name || seen.has(nameKey(name))) return [];
    seen.add(nameKey(name));
    return [name];
  });
}

/** One name per line, as pasted from a list. */
export function parseNameList(text: string): string[] {
  return newNames(text.split(/\r?\n/u), []);
}

/** Address of a student who signs in by name; Supabase Auth needs one. */
export function studentEmail(uniqueId: string): string {
  return `${uniqueId}@${STUDENT_EMAIL_DOMAIN}`;
}

/** The email to show, or null for students who sign in by name. */
export function visibleEmail(email: string): string | null {
  return email.endsWith(`@${STUDENT_EMAIL_DOMAIN}`) ? null : email;
}

const BROWSERS: [RegExp, string][] = [
  [/Edg/u, "Edge"],
  [/OPR/u, "Opera"],
  [/Firefox|FxiOS/u, "Firefox"],
  [/Chrome|CriOS/u, "Chrome"],
  [/Safari/u, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone/u, "iPhone"],
  [/iPad/u, "iPad"],
  [/Android/u, "Android"],
  [/Windows/u, "Windows"],
  [/Mac OS/u, "Mac"],
  [/Linux/u, "Linux"],
];

/** "Chrome, Windows" from a user agent, so the teacher can tell devices apart. */
export function deviceLabel(userAgent: string): string {
  const find = (table: [RegExp, string][]) => table.find(([pattern]) => pattern.test(userAgent))?.[1];
  return [find(BROWSERS), find(SYSTEMS)].filter(Boolean).join(", ");
}
