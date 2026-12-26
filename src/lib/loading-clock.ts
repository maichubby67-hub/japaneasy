import { LOADING_RESUME_MS } from "@/constants/loading";

let startedAt = 0;
let endedAt: number | null = null;

/**
 * Milliseconds the current wait has lasted. Opening a page can show several
 * loading screens in a row (login check, then data); they share one ride
 * instead of sending the bunny back to the start each time.
 */
export function loadingElapsed(): number {
  if (typeof window === "undefined") return 0;
  const now = performance.now();
  if (endedAt === null || now - endedAt > LOADING_RESUME_MS) startedAt = now;
  return Math.round(now - startedAt);
}

export function markLoadingEnd() {
  endedAt = performance.now();
}
