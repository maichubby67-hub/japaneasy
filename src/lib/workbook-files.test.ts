import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readWorkbookPackage } from "./workbook-upload";

/**
 * Checks a real lesson package before it is uploaded. The files are private,
 * so the path is given by hand:
 * WORKBOOK_ZIP=<path to zip> npx vitest run src/lib/workbook-files.test.ts
 */
const path = process.env.WORKBOOK_ZIP;

describe.skipIf(!path)("lesson package", () => {
  it("has no problems", () => {
    const found = readWorkbookPackage(readFileSync(path ?? ""));
    expect((found?.workbooks.length ?? 0) + (found?.flashcards.size ?? 0)).toBeGreaterThan(0);
    expect(found?.problems).toEqual([]);
  });
});
