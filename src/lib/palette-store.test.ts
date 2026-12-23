import { describe, expect, it } from "vitest";
import { DEFAULT_EXAM_PALETTE, EXAM_PALETTES } from "@/constants/app";
import { parsePalette } from "./palette-store";

describe("parsePalette", () => {
  it("keeps every known palette", () => {
    for (const p of EXAM_PALETTES) expect(parsePalette(p)).toBe(p);
  });
  it("falls back to the default for missing or unknown values", () => {
    expect(parsePalette(null)).toBe(DEFAULT_EXAM_PALETTE);
    expect(parsePalette("neon")).toBe(DEFAULT_EXAM_PALETTE);
  });
});
