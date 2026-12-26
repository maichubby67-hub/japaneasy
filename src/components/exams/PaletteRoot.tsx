"use client";

import { EXAM_THEME_PREFIX } from "@/constants/app";
import { usePalette } from "@/lib/palette-store";

/** Applies the palette picked on this device; teacher pages keep their own. */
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
