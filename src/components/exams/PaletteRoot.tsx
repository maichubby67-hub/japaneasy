"use client";

import { EXAM_THEME_PREFIX } from "@/constants/app";
import { usePalette } from "@/lib/palette-store";

/** Applies the student's palette to the /de-thi pages. */
export function PaletteRoot({ children }: { children: React.ReactNode }) {
  const palette = usePalette();
  return (
    <div
      data-theme={`${EXAM_THEME_PREFIX}${palette}`}
      className="hoa safe-area min-h-dvh"
    >
      {children}
    </div>
  );
}
