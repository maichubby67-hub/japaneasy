import { describe, expect, it } from "vitest";
import { DEFAULT_EXAM_PALETTE, DEFAULT_TEACHER_PALETTE, EXAM_PALETTES, TEACHER_PALETTES } from "@/constants/app";
import { parsePalette } from "./palette-store";

describe("parsePalette", () => {
  it("keeps every known palette", () => {
    for (const p of EXAM_PALETTES) expect(parsePalette("student", p)).toBe(p);
    for (const p of TEACHER_PALETTES) expect(parsePalette("teacher", p)).toBe(p);
  });
  it("falls back to the area's default for missing or unknown values", () => {
    expect(parsePalette("student", null)).toBe(DEFAULT_EXAM_PALETTE);
    expect(parsePalette("student", "neon")).toBe(DEFAULT_EXAM_PALETTE);
    expect(parsePalette("teacher", null)).toBe(DEFAULT_TEACHER_PALETTE);
  });
  it("keeps the teacher-only palette away from students", () => {
    expect(parsePalette("student", "cottage")).toBe(DEFAULT_EXAM_PALETTE);
  });
});
