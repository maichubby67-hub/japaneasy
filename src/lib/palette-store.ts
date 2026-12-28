"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { DEFAULT_PALETTE, EXAM_STORAGE_KEYS, FRIENDS_PALETTE, PALETTES, type Palette } from "@/constants/app";
import { ROUTES } from "@/constants/routes";

/** Teacher and student pages remember their palettes separately. */
export type PaletteArea = "student" | "teacher";

const STORAGE_KEYS: Record<PaletteArea, string> = {
  student: EXAM_STORAGE_KEYS.palette,
  teacher: EXAM_STORAGE_KEYS.teacherPalette,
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

/** Unknown or missing values fall back to the default palette. */
export function parsePalette(raw: string | null): Palette {
  return PALETTES.find((p) => p === raw) ?? DEFAULT_PALETTE;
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
    () => parsePalette(localStorage.getItem(STORAGE_KEYS[area])),
    () => DEFAULT_PALETTE,
  );
}

/** Whether the palette on screen comes with the moving Sylvanian friends. */
export function useShowsFriends(): boolean {
  return usePalette() === FRIENDS_PALETTE;
}

export function setPalette(area: PaletteArea, palette: Palette) {
  localStorage.setItem(STORAGE_KEYS[area], palette);
  for (const l of listeners) l();
}
