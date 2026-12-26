/** Bunny on a bicycle, made from the owner's pictures (see public/illustrations/README.md). */
export const BIKE_BUNNY = { src: "/illustrations/loading/bike-bunny.webp", width: 224, height: 311 } as const;

export interface GuestRider {
  src: string;
  width: number;
  height: number;
  /** Width compared with the bunny. */
  scale: number;
  /** A plain picture that stays in the middle while the bar fills below it. */
  still?: boolean;
}

/** Our own decoration around a still picture: position in % of the scene, size in px, delay in seconds. */
export const SCENE_CLOUDS = [
  { top: 4, size: 46, delay: 0 },
  { top: 52, size: 34, delay: 2.4 },
  { top: 28, size: 28, delay: 4.6 },
] as const;
export const SCENE_PETALS = [
  { left: 2, size: 18, delay: 0 },
  { left: 20, size: 13, delay: 1.7 },
  { left: 76, size: 15, delay: 0.9 },
  { left: 94, size: 18, delay: 2.5 },
] as const;
export const SCENE_SPARKLES = [
  { left: 16, top: 30, size: 18, delay: 0 },
  { left: 84, top: 14, size: 22, delay: 0.5 },
  { left: 90, top: 66, size: 14, delay: 0.9 },
  { left: 8, top: 74, size: 14, delay: 1.2 },
] as const;
export const PETAL_SRC = "/illustrations/loading/blossom.svg";

/** Characters that take turns with the bunny, one per wait; all cut out of the owner's pictures. */
export const GUEST_RIDERS: readonly GuestRider[] = [
  { src: "/illustrations/loading/unicorn-hamster.svg", width: 298, height: 345, scale: 1.12 },
  { src: "/illustrations/loading/flying-still.webp", width: 213, height: 289, scale: 0.98, still: true },
  { src: "/illustrations/loading/swim-ring-still.webp", width: 114, height: 103, scale: 1.12, still: true },
];

/** Remembers in this browser whose turn is next. */
export const RIDER_TURN_KEY = "japaneasy.v1.loading-rider";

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
