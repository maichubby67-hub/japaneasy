/** Query parameter carrying why a magic link failed back to /login. */
export const LOGIN_ERROR_PARAM = "error";

export const ROUTES = {
  prototype: "/prototype",
  login: "/login",
  authCallback: "/auth/callback",
  authConfirm: "/auth/confirm",
  signOut: "/auth/signout",
  teacher: "/teacher",
  teacherClasses: "/teacher/classes",
  teacherImports: "/teacher/imports",
  teacherImport: (id: string) => `/teacher/imports/${id}`,
  teacherAssignments: "/teacher/assignments",
  teacherNewAssignment: "/teacher/assignments/new",
  teacherAssignment: (id: string) => `/teacher/assignments/${id}`,
  teacherAssignmentPreview: (id: string) => `/teacher/assignments/${id}/preview`,
  homework: "/homework",
  homeworkItem: (id: string) => `/homework/${id}`,
  exams: "/de-thi",
  exam: (id: string) => `/de-thi/${id}`,
  workbook: (id: string) => `/de-thi/bai-tap/${id}`,
  workbookPart: (id: string, partId: string) => `/de-thi/bai-tap/${id}/${partId}`,
} as const;
