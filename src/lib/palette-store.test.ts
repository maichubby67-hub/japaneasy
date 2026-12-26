import { describe, expect, it } from "vitest";
import { DEFAULT_PALETTE, PALETTES } from "@/constants/app";
import { parsePalette } from "./palette-store";

describe("parsePalette", () => {
  it("keeps every known palette", () => {
    for (const p of PALETTES) expect(parsePalette(p)).toBe(p);
  });
  it("falls back to the default for missing or unknown values", () => {
    expect(parsePalette(null)).toBe(DEFAULT_PALETTE);
    expect(parsePalette("neon")).toBe(DEFAULT_PALETTE);
  });
});
