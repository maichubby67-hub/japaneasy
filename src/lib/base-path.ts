/** Folder the site is served from ("/japaneasy" on GitHub Pages, "" locally). Set in next.config.ts. */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** For URLs Next.js does not prefix itself: public images and links in emails. */
export function withBasePath(path: string): string {
  return `${BASE_PATH}${path}`;
}
