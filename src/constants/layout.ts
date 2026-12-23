/**
 * Responsive layout tokens (spec: "Spec giao diện co giãn", option A).
 * Breakpoints are Tailwind defaults: base = phone, md = iPad portrait,
 * lg = iPad landscape / 13" laptop, xl = laptop, 2xl = projector.
 * Class strings are complete literals so Tailwind can detect them.
 */

/** Centered content widths, chosen per screen type. */
export const CONTAINER = {
  /** Homework runner, login, flashcards: short lines, easy to read. */
  reading: "max-w-[720px]",
  /** Dashboards, lists, teacher pages: room for a 3-column grid. */
  dashboard: "max-w-[1120px]",
  /** V1 exam and homework pages: fill laptop screens, cap on very wide ones. */
  fluid: "max-w-[1760px]",
  /** Live quiz console on a projector. */
  stage: "max-w-[1600px]",
} as const;
export type ContainerSize = keyof typeof CONTAINER;

/** Equal left/right page padding: 16 / 24 / 32 / 48px. */
export const PAGE_PADDING = "px-4 md:px-6 xl:px-8 2xl:px-12";

/** Gap between cards: 16px on phones, 24px from iPad up. */
export const CARD_GAP = "gap-4 md:gap-6";

/** Minimum touch target on phone and iPad. */
export const TAP_TARGET_PX = 48;
/** Minimum height of a multiple-choice answer button. */
export const CHOICE_MIN_PX = 56;
/** Height of the student bottom tab bar on phones (plus safe area). */
export const BOTTOM_TAB_PX = 64;
