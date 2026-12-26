import { describe, expect, it } from "vitest";
import type { Workbook, WorkbookPart } from "./workbook";
import { alignPartIds, mergeWorkbooks } from "./workbook-parts";

const part = (id: string, title: string, exercise = "e"): WorkbookPart => ({
  id,
  title,
  groups: [{ id: exercise, title: exercise, items: [{ id: `${exercise}-1`, kind: "choice", prompt: "p", choices: ["a", "b"], correctIndex: 0 }] }],
});
const bai2: Workbook = { id: "bai-2", lesson: 2, title: "Bài 2", parts: [part("renshuu", "Renshuu B"), part("mondai", "Mondai")] };

describe("alignPartIds", () => {
  it("reuses the id of a part with the same title", () => {
    expect(alignPartIds(bai2, [part("rb", "Renshuu B (練習B)"), part("kj", "Kanji")]).map((p) => p.id)).toEqual(["renshuu", "kj"]);
  });
  it("never gives two parts of a file the same id", () => {
    expect(alignPartIds(bai2, [part("rb", "Renshuu B"), part("renshuu", "Khác")]).map((p) => p.id)).toEqual(["rb", "renshuu"]);
  });
});

describe("mergeWorkbooks", () => {
  it("replaces one part in place, adds new parts and new lessons, and keeps the rest", () => {
    const merged = mergeWorkbooks([bai2], [
      { lesson: 28, part_id: "rb", position: 0, content: part("rb", "Renshuu B") },
      { lesson: 2, part_id: "kj", position: 1, content: part("kj", "Kanji") },
      { lesson: 2, part_id: "renshuu", position: 0, content: part("renshuu", "Renshuu B", "new") },
    ]);
    expect(merged.map((w) => w.id)).toEqual(["bai-2", "bai-28"]);
    expect(merged[0].parts.map((p) => [p.id, p.groups[0].id])).toEqual([["renshuu", "new"], ["mondai", "e"], ["kj", "e"]]);
    expect(bai2.parts).toHaveLength(2);
  });
});
