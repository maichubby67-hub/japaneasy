import { describe, expect, it } from "vitest";
import { ROUTES } from "@/constants/routes";
import { navState, STUDENT_LINKS, TEACHER_LINKS } from "./nav";

describe("navState", () => {
  it("marks the section root as active with no back link", () => {
    const s = navState(TEACHER_LINKS, ROUTES.teacherClasses);
    expect(s.active?.href).toBe(ROUTES.teacherClasses);
    expect(s.backHref).toBeNull();
  });

  it("picks the longest matching section, not the /teacher prefix", () => {
    const s = navState(TEACHER_LINKS, ROUTES.teacherAssignment("abc"));
    expect(s.active?.href).toBe(ROUTES.teacherAssignments);
    expect(s.backHref).toBe(ROUTES.teacherAssignments);
  });

  it("gives a back link from a homework item to the list", () => {
    const s = navState(STUDENT_LINKS, ROUTES.homeworkItem("x"));
    expect(s.active?.href).toBe(ROUTES.homework);
    expect(s.backHref).toBe(ROUTES.homework);
  });

  it("shows the PDF import as part of the exercise bank", () => {
    const s = navState(TEACHER_LINKS, ROUTES.teacherImports);
    expect(s.active?.href).toBe(ROUTES.teacherExercises);
    expect(s.backHref).toBe(ROUTES.teacherExercises);
  });

  it("treats a trailing slash as the same page", () => {
    const s = navState(TEACHER_LINKS, `${ROUTES.teacherClasses}/`);
    expect(s.active?.href).toBe(ROUTES.teacherClasses);
    expect(s.backHref).toBeNull();
  });

  it("does not match a path that only shares a text prefix", () => {
    const s = navState(STUDENT_LINKS, "/homeworkx");
    expect(s.active).toBeNull();
    expect(s.backHref).toBeNull();
  });
});
