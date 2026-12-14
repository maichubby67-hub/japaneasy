import { describe, expect, it } from "vitest";
import { assignmentRecipients, effectiveScore, homeworkStatus, isFutureDate } from "./homework";

describe("homeworkStatus", () => {
  const now = new Date("2026-12-14T10:00:00Z");
  it("is done once submitted, even after the deadline", () => {
    expect(homeworkStatus("2026-12-01T00:00:00Z", true, now)).toBe("done");
  });
  it("is overdue after the due time when not submitted", () => {
    expect(homeworkStatus("2026-12-14T09:59:59Z", false, now)).toBe("overdue");
  });
  it("is todo before the due time", () => {
    expect(homeworkStatus("2026-12-20T16:59:00Z", false, now)).toBe("todo");
  });
});

describe("assignmentRecipients", () => {
  const students = [
    { id: "a", class_id: "c1" },
    { id: "b", class_id: "c2" },
    { id: "c", class_id: null },
  ];
  it("includes class members and named students once each", () => {
    const r = assignmentRecipients(
      [
        { class_id: "c1", student_id: null },
        { class_id: null, student_id: "c" },
        { class_id: null, student_id: "a" },
      ],
      students,
    );
    expect(r.map((s) => s.id)).toEqual(["a", "c"]);
  });
});

describe("effectiveScore", () => {
  it("prefers the teacher override, including zero", () => {
    expect(effectiveScore({ score: 3, override_score: null })).toBe(3);
    expect(effectiveScore({ score: 3, override_score: 0 })).toBe(0);
  });
});

describe("isFutureDate", () => {
  const now = new Date("2026-12-14T10:00:00Z");
  it("rejects past, equal and invalid dates", () => {
    expect(isFutureDate(new Date("2026-12-14T10:00:00Z"), now)).toBe(false);
    expect(isFutureDate(new Date("invalid"), now)).toBe(false);
    expect(isFutureDate(new Date("2026-12-15T00:00:00Z"), now)).toBe(true);
  });
});
