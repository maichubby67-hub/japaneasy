import { describe, expect, it } from "vitest";
import { N4_LAST_LESSON, N5_FIRST_LESSON } from "@/constants/app";
import { parseFurigana, plainText } from "@/domain/furigana";
import { lessonPoints } from "./course-plan";

/** Longer points break over too many lines of a calendar column. */
const LONGEST_POINT = 12;
const HAS_KANJI = /\p{Script=Han}/u;
const LESSONS = Array.from({ length: N4_LAST_LESSON - N5_FIRST_LESSON + 1 }, (_, i) => N5_FIRST_LESSON + i);

describe("lessonPoints", () => {
  it.each(LESSONS)("lesson %i has short points in Japanese with a reading on every kanji", (lesson) => {
    const points = lessonPoints(lesson);
    expect(points.length).toBeGreaterThan(0);
    for (const point of points) {
      expect(plainText(point).length, point).toBeLessThanOrEqual(LONGEST_POINT);
      expect(plainText(point), point).not.toMatch(/\p{Script=Latin}/u);
      expect(parseFurigana(point).filter((s) => !s.reading && HAS_KANJI.test(s.text)), point).toEqual([]);
    }
  });
  it("has none outside the course", () => {
    expect(lessonPoints(N4_LAST_LESSON + 1)).toEqual([]);
  });
});
