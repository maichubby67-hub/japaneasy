import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { SAMPLE_FLASHCARDS } from "@/test/sample-flashcards";
import { SAMPLE_WORKBOOKS } from "@/test/sample-workbooks";
import { mergeLessons, packageLessonIds, readWorkbookPackage } from "./workbook-upload";

const [withPicture, plain] = SAMPLE_WORKBOOKS;
const json = (value: unknown) => strToU8(JSON.stringify(value));

describe("readWorkbookPackage", () => {
  it("reads lessons and their pictures, in lesson order", () => {
    const found = readWorkbookPackage(
      zipSync({ "bai-26.json": json(plain), "bai-2.json": json(withPicture), "images/bai-2/sample.png": new Uint8Array([1]) }),
    );
    expect(found?.problems).toEqual([]);
    expect(found?.workbooks.map((w) => w.id)).toEqual(["bai-2", "bai-26"]);
    expect([...(found?.images.keys() ?? [])]).toEqual(["bai-2/sample.png"]);
  });

  it("names the file and what is wrong with it", () => {
    const found = readWorkbookPackage(
      zipSync({ "bai-2.json": json(withPicture), "bai-3.json": strToU8("{"), "bai-26.json": json({ id: "bai-26" }) }),
    );
    expect(found?.problems).toContain("bai-2.json: bai-2/sample.png");
    expect(found?.problems).toContain("bai-3.json: JSON");
    expect(found?.problems.some((p) => p.startsWith("bai-26.json: lesson"))).toBe(true);
  });

  it("is null for a file that is not a lesson package", () => {
    expect(readWorkbookPackage(strToU8("PDF"))).toBeNull();
    expect(readWorkbookPackage(zipSync({ "photo.png": new Uint8Array([1]) }))).toBeNull();
  });
});

describe("flashcards in a package", () => {
  const cards = { "flashcards/bai-2.json": json(SAMPLE_FLASHCARDS) };
  const pictures = Object.fromEntries(
    ["c", "p", "t"].map((part) => [`images/kanji-1/65e5${part}.webp`, new Uint8Array([1])]),
  );

  it("reads cards on their own, with their pictures", () => {
    const found = readWorkbookPackage(zipSync({ ...cards, ...pictures }));
    expect(found?.problems).toEqual([]);
    expect(found?.workbooks).toEqual([]);
    expect(found && packageLessonIds(found)).toEqual(["bai-2"]);
    expect(found?.images.size).toBe(3);
  });

  it("names a missing picture", () => {
    expect(readWorkbookPackage(zipSync(cards))?.problems).toContain("flashcards/bai-2.json: kanji-1/65e5c.webp");
  });

  it("changes exercises and cards apart", () => {
    const only = readWorkbookPackage(zipSync({ ...cards, ...pictures }));
    const lesson = readWorkbookPackage(
      zipSync({ "bai-2.json": json(withPicture), "images/bai-2/sample.png": new Uint8Array([1]) }),
    );
    if (!only || !lesson) throw new Error("package not read");
    const withCards = { ...withPicture, flashcards: SAMPLE_FLASHCARDS };
    expect(mergeLessons(only, [withPicture])).toEqual([withCards]);
    expect(mergeLessons(lesson, [{ ...withCards, title: "old" }])).toEqual([withCards]);
    expect(mergeLessons(lesson, [])).toEqual([withPicture]);
    // Cards without their lesson have nowhere to go.
    expect(mergeLessons(only, [])).toEqual([]);
  });
});
