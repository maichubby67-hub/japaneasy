import { describe, expect, it } from "vitest";
import { homeworkStatus } from "./homework";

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
