import { ROUTES } from "./routes";

/** Folder of the owner's Sylvanian Families cut-outs (see public/illustrations/README.md). */
export const FRIENDS_DIR = "/illustrations/sylvanian";

/** Pixel size of each cut-out file, so the browser reserves its space. */
export const FRIEND_SIZES = {
  "baby-cart": [342, 260],
  "backpack-cat": [159, 260],
  "bag-bunny": [171, 260],
  "basket-bunny": [177, 260],
  "beret-dog": [170, 260],
  "bunny-babies": [242, 218],
  "car-bunny": [222, 260],
  "car-pair": [372, 259],
  "chef-bunny": [162, 260],
  "cloud-fairy": [161, 260],
  "deer-crown": [186, 260],
  "fairy-cat": [216, 260],
  "lily-bunny": [237, 300],
  "mushroom-squirrel": [265, 300],
  "school-pair": [278, 249],
  "scooter-cat": [194, 260],
  snail: [173, 248],
  "star-squirrel": [197, 260],
  "strawberry-cat": [238, 260],
  "tophat-bunny": [162, 260],
  "train-cat": [243, 260],
  unicorn: [156, 260],
  "witch-cat": [195, 260],
} as const satisfies Record<string, readonly [width: number, height: number]>;
export type FriendName = keyof typeof FRIEND_SIZES;
export const FRIEND_NAMES = Object.keys(FRIEND_SIZES) as FriendName[];

/** Whether a stored avatar is a picture this version has. */
export function isFriendName(name: string | null): name is FriendName {
  return name !== null && Object.hasOwn(FRIEND_SIZES, name);
}

/** sway: rocks on its feet; bob: small hops; float: hovers in the air; ride: crosses the whole scene. */
export type FriendMotion = "sway" | "bob" | "float" | "ride";

export interface FriendSpot {
  name: FriendName;
  /** Left edge, in % of the scene width. Ignored by "ride". */
  left: number;
  motion: FriendMotion;
  /** Height compared with the other friends. */
  scale?: number;
  /** Left out on phones, where the scene is narrow. */
  wideOnly?: boolean;
}

export interface FriendScene {
  /** On the top edge of the first card; the house stands behind, at about 62-85% of the width. */
  top: readonly FriendSpot[];
  /** On the grass below the last card. */
  bottom: readonly FriendSpot[];
}

const HOME_SCENE: FriendScene = {
  top: [
    { name: "lily-bunny", left: 9, motion: "sway", scale: 1.1 },
    { name: "star-squirrel", left: 23, motion: "bob", wideOnly: true },
    { name: "strawberry-cat", left: 36, motion: "sway" },
    { name: "mushroom-squirrel", left: 50, motion: "float", wideOnly: true },
    { name: "tophat-bunny", left: 88, motion: "bob", wideOnly: true },
    { name: "scooter-cat", left: 0, motion: "ride", scale: 0.8 },
  ],
  bottom: [
    { name: "baby-cart", left: 6, motion: "sway" },
    { name: "fairy-cat", left: 34, motion: "float", wideOnly: true },
    { name: "unicorn", left: 56, motion: "bob" },
    { name: "deer-crown", left: 82, motion: "sway" },
  ],
};

/** The friends of each section, by the href of its tab. */
export const FRIEND_SCENES: Readonly<Record<string, FriendScene>> = {
  [ROUTES.teacher]: HOME_SCENE,
  [ROUTES.teacherClasses]: {
    top: [
      { name: "school-pair", left: 6, motion: "sway" },
      { name: "backpack-cat", left: 34, motion: "bob" },
      { name: "cloud-fairy", left: 50, motion: "float", wideOnly: true },
      { name: "basket-bunny", left: 88, motion: "sway", wideOnly: true },
      { name: "car-pair", left: 0, motion: "ride", scale: 0.8 },
    ],
    bottom: HOME_SCENE.bottom,
  },
  [ROUTES.teacherExercises]: {
    top: [
      { name: "chef-bunny", left: 6, motion: "bob" },
      { name: "beret-dog", left: 22, motion: "sway", wideOnly: true },
      { name: "bag-bunny", left: 38, motion: "bob" },
      { name: "cloud-fairy", left: 52, motion: "float", wideOnly: true },
      { name: "snail", left: 0, motion: "ride", scale: 0.7 },
    ],
    bottom: HOME_SCENE.bottom,
  },
  [ROUTES.homework]: {
    top: [
      { name: "backpack-cat", left: 6, motion: "bob" },
      { name: "school-pair", left: 22, motion: "sway", wideOnly: true },
      { name: "strawberry-cat", left: 42, motion: "sway" },
      { name: "cloud-fairy", left: 54, motion: "float", wideOnly: true },
      { name: "tophat-bunny", left: 88, motion: "bob", wideOnly: true },
      { name: "scooter-cat", left: 0, motion: "ride", scale: 0.8 },
    ],
    bottom: HOME_SCENE.bottom,
  },
  [ROUTES.schedule]: {
    top: [
      { name: "beret-dog", left: 6, motion: "sway" },
      { name: "bag-bunny", left: 23, motion: "bob", wideOnly: true },
      { name: "fairy-cat", left: 40, motion: "float" },
      { name: "star-squirrel", left: 88, motion: "bob", wideOnly: true },
      { name: "train-cat", left: 0, motion: "ride", scale: 0.8 },
    ],
    bottom: HOME_SCENE.bottom,
  },
  [ROUTES.materials]: {
    top: [
      { name: "basket-bunny", left: 6, motion: "bob" },
      { name: "chef-bunny", left: 22, motion: "sway", wideOnly: true },
      { name: "witch-cat", left: 40, motion: "sway" },
      { name: "cloud-fairy", left: 54, motion: "float", wideOnly: true },
      { name: "car-pair", left: 0, motion: "ride", scale: 0.8 },
    ],
    bottom: HOME_SCENE.bottom,
  },
  [ROUTES.teacherProgress]: {
    top: [
      { name: "star-squirrel", left: 6, motion: "bob" },
      { name: "basket-bunny", left: 22, motion: "sway", wideOnly: true },
      { name: "deer-crown", left: 39, motion: "sway" },
      { name: "fairy-cat", left: 52, motion: "float", wideOnly: true },
      { name: "car-pair", left: 0, motion: "ride", scale: 0.8 },
    ],
    bottom: HOME_SCENE.bottom,
  },
  [ROUTES.teacherAssignments]: {
    top: [
      { name: "witch-cat", left: 6, motion: "sway" },
      { name: "car-bunny", left: 23, motion: "bob", wideOnly: true },
      { name: "tophat-bunny", left: 40, motion: "sway" },
      { name: "cloud-fairy", left: 52, motion: "float", wideOnly: true },
      { name: "train-cat", left: 0, motion: "ride", scale: 0.8 },
    ],
    bottom: HOME_SCENE.bottom,
  },
};
export const DEFAULT_FRIEND_SCENE = HOME_SCENE;
