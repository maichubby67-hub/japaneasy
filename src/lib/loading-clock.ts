import { GUEST_RIDERS, LOADING_RESUME_MS, RIDER_TURN_KEY } from "@/constants/loading";

export interface LoadingRide {
  /** Milliseconds the current wait has lasted. */
  elapsed: number;
  /** Index in GUEST_RIDERS, or null for the bunny. */
  guest: number | null;
}

let startedAt = 0;
let endedAt: number | null = null;
let guest: number | null = null;

/** Next in line, guests first and then the bunny (null), continuing where the last visit stopped. */
function nextInLine(): number | null {
  try {
    const turn = Number(localStorage.getItem(RIDER_TURN_KEY)) || 0;
    localStorage.setItem(RIDER_TURN_KEY, String((turn + 1) % (GUEST_RIDERS.length + 1)));
    return turn < GUEST_RIDERS.length ? turn : null;
  } catch {
    // Storage blocked: the first guest is fine.
    return 0;
  }
}

/**
 * The ride to show. Opening a page can show several loading screens in a row
 * (login check, then data); they share one ride instead of starting again.
 * The first wait after opening the site keeps the bunny, because the page file
 * already shows it before any script runs; each later wait gets the next in line.
 */
export function currentRide(): LoadingRide {
  if (typeof window === "undefined") return { elapsed: 0, guest: null };
  const now = performance.now();
  if (endedAt === null) {
    startedAt = now;
  } else if (now - endedAt > LOADING_RESUME_MS) {
    startedAt = now;
    // Counts as running from here, so a repeated render does not skip a guest.
    endedAt = now;
    guest = nextInLine();
  }
  return { elapsed: Math.round(now - startedAt), guest };
}

export function markLoadingEnd() {
  endedAt = performance.now();
}
