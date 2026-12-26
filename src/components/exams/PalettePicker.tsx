"use client";

import { EXAM_THEME_PREFIX } from "@/constants/app";
import { EXAM } from "@/constants/labels.vi";
import { PALETTE_AREAS, setPalette, usePalette, usePaletteArea } from "@/lib/palette-store";

/** Row of round swatches; the choice is kept in this browser. */
export function PalettePicker({ showLabel = false }: { showLabel?: boolean }) {
  const area = usePaletteArea();
  const current = usePalette();
  return (
    <div
      role="group"
      aria-label={EXAM.paletteLabel}
      className="flex items-center gap-2"
    >
      {showLabel && <span className="hidden text-sm font-bold sm:inline">{EXAM.paletteLabel}</span>}
      {PALETTE_AREAS[area].palettes.map((p) => (
        <button
          key={p}
          type="button"
          data-theme={`${EXAM_THEME_PREFIX}${p}`}
          className="palette-swatch shrink-0"
          aria-pressed={p === current}
          aria-label={EXAM.paletteNames[p]}
          title={EXAM.paletteNames[p]}
          onClick={() => setPalette(area, p)}
        />
      ))}
    </div>
  );
}
