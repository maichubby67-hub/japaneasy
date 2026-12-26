/** Bunny on a bicycle, made from the owner's pictures (see public/illustrations/README.md). */
export const BIKE_BUNNY = { src: "/illustrations/loading/bike-bunny.webp", width: 224, height: 311 } as const;

/** A loading screen that opens this soon after another one continues its ride. */
export const LOADING_RESUME_MS = 1000;

/** Snow: position in % of the width, seconds to fall, how far it has fallen at the start (0-1). */
export const SNOWFLAKES = [
  { left: 7, fall: 13, phase: 0.2, size: 16 },
  { left: 19, fall: 17, phase: 0.75, size: 12 },
  { left: 31, fall: 15, phase: 0.05, size: 14 },
  { left: 46, fall: 19, phase: 0.55, size: 12 },
  { left: 63, fall: 14, phase: 0.9, size: 16 },
  { left: 76, fall: 18, phase: 0.35, size: 12 },
  { left: 90, fall: 15, phase: 0.6, size: 16 },
] as const;
