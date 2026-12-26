import { describe, expect, it } from "vitest";
import { WORKBOOKS } from "@/data/workbooks";
import { groupBank } from "./exercise-bank";

describe("groupBank", () => {
  it("joins workbooks and single questions by lesson, in order", () => {
    const bank = groupBank(WORKBOOKS, [27, 1, 27]);
    expect(bank.map((l) => l.lesson)).toEqual([...new Set([1, ...WORKBOOKS.map((w) => w.lesson)])]);
    expect(bank[0]).toEqual({ lesson: 1, parts: [], singleQuestions: 1 });
    const lesson27 = bank.find((l) => l.lesson === 27);
    expect(lesson27?.singleQuestions).toBe(2);
    expect(lesson27?.parts[0]).toMatchObject({ id: "bai-27/rb", href: "/de-thi/bai-tap?bai=27&phan=rb" });
  });
});
