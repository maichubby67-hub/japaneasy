"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  DEFAULT_EXAM_PALETTE,
  DEFAULT_TEACHER_PALETTE,
  EXAM_PALETTES,
  EXAM_STORAGE_KEYS,
  TEACHER_PALETTES,
  type TeacherPalette,
} from "@/constants/app";
import { ROUTES } from "@/constants/routes";

/** Teacher and student pages remember their palettes separately. */
export type PaletteArea = "student" | "teacher";
/** Any palette; the teacher list holds the student ones too. */
export type Palette = TeacherPalette;

export const PALETTE_AREAS: Record<
  PaletteArea,
  { storageKey: string; palettes: readonly Palette[]; fallback: Palette }
> = {
  student: { storageKey: EXAM_STORAGE_KEYS.palette, palettes: EXAM_PALETTES, fallback: DEFAULT_EXAM_PALETTE },
  teacher: {
    storageKey: EXAM_STORAGE_KEYS.teacherPalette,
    palettes: TEACHER_PALETTES,
    fallback: DEFAULT_TEACHER_PALETTE,
  },
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Unknown or missing values fall back to the area's default palette. */
export function parsePalette(area: PaletteArea, raw: string | null): Palette {
  const { palettes, fallback } = PALETTE_AREAS[area];
  return palettes.find((p) => p === raw) ?? fallback;
}

export function usePaletteArea(): PaletteArea {
  const pathname = usePathname();
  return pathname === ROUTES.teacher || pathname.startsWith(`${ROUTES.teacher}/`) ? "teacher" : "student";
}

/** The palette picked on this device for the area on screen. */
export function usePalette(): Palette {
  const area = usePaletteArea();
  return useSyncExternalStore(
    subscribe,
    () => parsePalette(area, localStorage.getItem(PALETTE_AREAS[area].storageKey)),
    () => PALETTE_AREAS[area].fallback,
  );
}

export function setPalette(area: PaletteArea, palette: Palette) {
  localStorage.setItem(PALETTE_AREAS[area].storageKey, palette);
  for (const l of listeners) l();
}
