/** Bunny on a bicycle, made from the owner's pictures (see public/illustrations/README.md). */
export const BIKE_BUNNY = { src: "/illustrations/loading/bike-bunny.webp", width: 224, height: 311 } as const;

/** A loading screen that opens this soon after another one continues its ride. */
export const LOADING_RESUME_MS = 1000;

/** Noto emoji on the tiles, in the order of LMS.loadingTiles. */
export const TILE_EMOJI = ["onigiri", "blossom", "dango"].map((name) => `/illustrations/loading/${name}.svg`);
export const TILE_EMOJI_SIZE = 128;

/** Characters drifting down: position in % of the width, seconds to fall, how far fallen at the start (0-1), size in px. */
export const FLOATING_CHARS = [
  { char: "い", left: 5, fall: 17, phase: 0.2, size: 18 },
  { char: "日", left: 16, fall: 21, phase: 0.72, size: 16 },
  { char: "う", left: 33, fall: 19, phase: 0.02, size: 16 },
  { char: "本", left: 52, fall: 23, phase: 0.62, size: 18 },
  { char: "え", left: 68, fall: 18, phase: 0.88, size: 16 },
  { char: "語", left: 80, fall: 22, phase: 0.42, size: 18 },
  { char: "お", left: 90, fall: 19, phase: 0.12, size: 16 },
] as const;
