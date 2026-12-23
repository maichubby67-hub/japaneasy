"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_EXAM_PALETTE,
  EXAM_PALETTES,
  EXAM_STORAGE_KEYS,
  type ExamPalette,
} from "@/constants/app";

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
export function parsePalette(raw: string | null): ExamPalette {
  return (EXAM_PALETTES as readonly string[]).includes(raw ?? "")
    ? (raw as ExamPalette)
    : DEFAULT_EXAM_PALETTE;
}

function getSnapshot(): ExamPalette {
  return parsePalette(localStorage.getItem(EXAM_STORAGE_KEYS.palette));
}

function getServerSnapshot(): ExamPalette {
  return DEFAULT_EXAM_PALETTE;
}

/** The palette picked on this device. */
export function usePalette(): ExamPalette {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setPalette(palette: ExamPalette) {
  localStorage.setItem(EXAM_STORAGE_KEYS.palette, palette);
  for (const l of listeners) l();
}
