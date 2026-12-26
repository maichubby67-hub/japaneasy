import { describe, expect, it } from "vitest";
import { parseTeacherLink } from "./teacher-link";

describe("parseTeacherLink", () => {
  it("reads the account and the key after #", () => {
    expect(parseTeacherLink("#email=teacher%40example.com&key=a-B_9")).toEqual({
      email: "teacher@example.com",
      key: "a-B_9",
    });
  });

  it("is null for any other address", () => {
    for (const hash of ["", "#", "#top", "#email=teacher%40example.com", "#email=x&key=y", "#key=y"]) {
      expect(parseTeacherLink(hash)).toBeNull();
    }
  });
});
