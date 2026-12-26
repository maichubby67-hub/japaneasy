"use client";

import { Palette } from "lucide-react";
import { useState } from "react";
import { EXAM } from "@/constants/labels.vi";
import { PalettePicker } from "./PalettePicker";

/** Small round button in the bottom left corner; opens the palettes and closes once one is picked. */
export function PaletteButton() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div
      className="fixed bottom-3 left-3 z-20 flex items-center gap-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        aria-label={EXAM.paletteLabel}
        title={EXAM.paletteLabel}
        aria-expanded={open}
        className="grid size-10 shrink-0 place-items-center rounded-full border-[1.5px] border-[color:var(--line-strong)] bg-surface"
        onClick={() => setOpen(!open)}
      >
        <Palette
          aria-hidden
          size={18}
        />
      </button>
      {open && (
        // Focusable, so a click between two swatches does not count as leaving.
        <div
          tabIndex={-1}
          className="panel px-3 py-2"
        >
          <PalettePicker onPicked={close} />
        </div>
      )}
    </div>
  );
}
