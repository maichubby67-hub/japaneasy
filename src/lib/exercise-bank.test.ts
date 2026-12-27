import { describe, expect, it } from "vitest";
import { workbookOutline } from "@/domain/workbook";
import { SAMPLE_WORKBOOKS } from "@/test/sample-workbooks";
import { groupBank, workbookIdsOf } from "./exercise-bank";

describe("groupBank", () => {
  it("joins workbooks and single questions by lesson, in order", () => {
    const bank = groupBank(SAMPLE_WORKBOOKS.map(workbookOutline), [26, 1, 26]);
    expect(bank.map((l) => l.lesson)).toEqual([1, 2, 26]);
    expect(bank[0]).toEqual({ lesson: 1, parts: [], singleQuestions: 1 });
    const lesson26 = bank.find((l) => l.lesson === 26);
    expect(lesson26?.singleQuestions).toBe(2);
    expect(lesson26?.parts[0]).toEqual({
      id: "bai-26/rb",
      title: "Renshuu B",
      href: "/de-thi/bai-tap?id=bai-26&phan=rb",
      exercises: [
        { id: "bai-26/rb/26-RB1", title: "Bài 1", questions: 1 },
        { id: "bai-26/rb/26-RB2", title: "Bài 2", questions: 1 },
      ],
    });
  });
});

describe("workbookIdsOf", () => {
  it("names each lesson once", () => {
    expect(workbookIdsOf(["bai-26/rb/26-RB1", "bai-26/fk/26-FK1", "bai-2/renshuu/2-RB1"])).toEqual(["bai-26", "bai-2"]);
    expect(workbookIdsOf([])).toEqual([]);
  });
});
