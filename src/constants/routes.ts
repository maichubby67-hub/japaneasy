/** Query parameter carrying why a magic link failed back to /login. */
export const LOGIN_ERROR_PARAM = "error";

/** Query parameter naming the row a detail page shows (static pages cannot have it in the path). */
export const ID_PARAM = "id";

/** Query parameter naming the lesson a page opens on. */
export const LESSON_PARAM = "bai";

/** Query parameter naming a workbook part: "rb" beside the lesson's id, "bai-26/rb" on the homework form. */
export const PART_PARAM = "phan";

const withId = (path: string, id: string) => `${path}?${ID_PARAM}=${encodeURIComponent(id)}`;

export const ROUTES = {
  prototype: "/prototype",
  /** Students enter here: class, name, private code. */
  entry: "/",
  /** The teacher's sign-in, by email. */
  login: "/login",
  authCallback: "/auth/callback",
  authConfirm: "/auth/confirm",
  teacher: "/teacher",
  teacherClasses: "/teacher/classes",
  teacherExercises: "/teacher/exercises",
  teacherExercisesOf: (lesson: number) => `/teacher/exercises?${LESSON_PARAM}=${lesson}`,
  teacherImports: "/teacher/imports",
  teacherImport: (id: string) => withId("/teacher/imports/review", id),
  /** Results by teaching session. */
  teacherProgress: "/teacher/progress",
  /** Control screen of the live class, shown on the projector. */
  teacherLive: "/teacher/live",
  teacherLiveSession: (id: string) => withId("/teacher/live", id),
  /** The live class as the student sees it. */
  live: "/live",
  teacherAssignments: "/teacher/assignments",
  teacherNewAssignment: "/teacher/assignments/new",
  /** Homework form opened from a teaching session, which it starts linked to. */
  teacherNewAssignmentFor: (sessionId: string) => withId("/teacher/assignments/new", sessionId),
  /** Homework form opened from the exercise bank, on that lesson. */
  teacherNewAssignmentForLesson: (lesson: number) => `/teacher/assignments/new?${LESSON_PARAM}=${lesson}`,
  teacherNewAssignmentForPart: (lesson: number, partRef: string) =>
    `/teacher/assignments/new?${LESSON_PARAM}=${lesson}&${PART_PARAM}=${encodeURIComponent(partRef)}`,
  teacherAssignment: (id: string) => withId("/teacher/assignments/detail", id),
  teacherAssignmentPreview: (id: string) => withId("/teacher/assignments/detail/preview", id),
  homework: "/homework",
  /** Teaching days and deadlines of the student's class. */
  schedule: "/schedule",
  /** Slides, documents and links of every lesson. */
  materials: "/materials",
  homeworkItem: (id: string) => withId("/homework/item", id),
  /** Flashcards of every lesson, for the teacher and students alike. */
  flashcards: "/flashcards",
  flashcardsOf: (lesson: number) => `/flashcards?${LESSON_PARAM}=${lesson}`,
  exams: "/de-thi",
  exam: (id: string) => `/de-thi/${id}`,
  workbook: (id: string) => withId("/de-thi/bai-tap", id),
  workbookPart: (id: string, partId: string) =>
    `${withId("/de-thi/bai-tap", id)}&${PART_PARAM}=${encodeURIComponent(partId)}`,
  /** A part opened at one of its exercises. */
  workbookGroup: (id: string, partId: string, groupId: string) =>
    `${withId("/de-thi/bai-tap", id)}&${PART_PARAM}=${encodeURIComponent(partId)}#${groupId}`,
} as const;
