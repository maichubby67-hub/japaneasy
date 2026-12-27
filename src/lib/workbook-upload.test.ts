import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { SAMPLE_WORKBOOKS } from "@/test/sample-workbooks";
import { readWorkbookPackage } from "./workbook-upload";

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
