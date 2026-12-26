// Zod schemas for data that crosses a trust boundary: draft questions from a
// PDF (text parser or Claude AI), the teacher's assignment form, and a
// student's homework submission. Server Actions parse input with these.
import { z } from "zod";
import {
  ASSIGNMENT_TITLE_MAX_LENGTH,
  FULL_NAME_MAX_LENGTH,
  MATERIAL_KINDS,
  MATERIAL_TITLE_MAX_LENGTH,
  MAX_CHOICES,
  MIN_CHOICES,
  N4_LAST_LESSON,
  OTP_MAX_DIGITS,
  OTP_MIN_DIGITS,
  N5_FIRST_LESSON,
  SESSION_CONTENT_MAX_LENGTH,
  SESSION_NUMBERS,
  SKILLS,
} from "@/constants/app";

export const LessonSchema = z.number().int().min(N5_FIRST_LESSON).max(N4_LAST_LESSON);
export const SessionSchema = z.union(SESSION_NUMBERS.map((n) => z.literal(n)));
export const SkillSchema = z.enum(SKILLS);
const NonEmpty = z.string().trim().min(1);

const DraftBase = {
  lesson: LessonSchema,
  session: SessionSchema,
  skill: SkillSchema,
  prompt: NonEmpty,
  passage: NonEmpty.optional(),
};

const DraftChoiceSchema = z
  .object({
    ...DraftBase,
    kind: z.literal("choice"),
    choices: z.array(NonEmpty).min(MIN_CHOICES).max(MAX_CHOICES),
    correctIndex: z.number().int().nonnegative(),
  })
  .refine((q) => q.correctIndex < q.choices.length, {
    message: "correctIndex out of range",
    path: ["correctIndex"],
  })
  .refine((q) => new Set(q.choices).size === q.choices.length, {
    message: "duplicate choices",
    path: ["choices"],
  });

const DraftFillSchema = z.object({
  ...DraftBase,
  kind: z.literal("fill"),
  acceptedAnswers: z.array(NonEmpty).min(1),
});

/** One question extracted from a PDF, before the teacher publishes it. */
export const DraftQuestionSchema = z.discriminatedUnion("kind", [
  DraftChoiceSchema,
  DraftFillSchema,
]);
export type DraftQuestion = z.infer<typeof DraftQuestionSchema>;

export const AssignmentTargetSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("class"), classId: z.uuid() }),
  z.object({ kind: z.literal("student"), studentId: z.uuid() }),
]);

/** Teacher's "create homework" form. `now` lets tests pin the clock. */
export function createAssignmentSchema(now: () => Date = () => new Date()) {
  return z.object({
    title: NonEmpty.max(ASSIGNMENT_TITLE_MAX_LENGTH),
    lesson: LessonSchema,
    dueAt: z.coerce.date().refine((d) => d.getTime() > now().getTime(), {
      message: "due date must be in the future",
    }),
    /** Teaching session this homework belongs to, if any. */
    classSessionId: z.uuid().nullable().default(null),
    /** Single bank questions. */
    questionIds: z.array(z.uuid()),
    /** Whole workbook exercises by their source_ref, e.g. "bai-26/rb/26-RB1". */
    exerciseRefs: z.array(NonEmpty).default([]),
    targets: z.array(AssignmentTargetSchema).min(1),
  }).refine((a) => a.questionIds.length + a.exerciseRefs.length > 0, {
    message: "nothing to assign",
    path: ["questionIds"],
  });
}
export type CreateAssignmentInput = z.input<ReturnType<typeof createAssignmentSchema>>;

/** Student answers keyed by question id: choice index, typed text, one text per box, or blank. */
export const AnswersSchema = z.record(
  z.string(),
  z.union([z.number().int(), z.string(), z.array(z.string()), z.null()]),
);

/** A student's homework submission; keys are question ids. */
export const SubmitAttemptSchema = z.object({
  assignmentId: z.uuid(),
  /** The workbook exercise being submitted; null = the single questions. */
  exerciseId: z.uuid().nullable().default(null),
  answers: AnswersSchema,
});
export type SubmitAttemptInput = z.input<typeof SubmitAttemptSchema>;

/** Autosaved, unsubmitted answers of the whole homework. */
export const SaveDraftSchema = SubmitAttemptSchema.omit({ exerciseId: true });
export type SaveDraftInput = z.infer<typeof SaveDraftSchema>;

/** Magic-link sign-in form. Full name is only used on first sign-up. */
export const LoginSchema = z.object({
  email: z.email(),
  fullName: z.string().trim().max(FULL_NAME_MAX_LENGTH).optional(),
});
export type LoginInput = z.infer<typeof LoginSchema>;

/** Teacher's PDF upload: where the file landed in Storage plus defaults. */
export const StartImportSchema = z.object({
  storagePath: z.string().min(1),
  fileName: z.string().min(1),
  lesson: LessonSchema,
  session: SessionSchema,
  skill: SkillSchema,
});
export type StartImportInput = z.infer<typeof StartImportSchema>;

export const DraftListSchema = z.array(DraftQuestionSchema);

/** A single question frozen into an assignment (answers included; server-only). */
export const SnapshotQuestionSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string(),
    kind: z.literal("choice"),
    prompt: z.string(),
    passage: z.string().optional(),
    choices: z.array(z.string()),
    correctIndex: z.number().int(),
  }),
  z.object({
    id: z.string(),
    kind: z.literal("fill"),
    prompt: z.string(),
    passage: z.string().optional(),
    acceptedAnswers: z.array(z.string()),
  }),
]);

/** Per-question grading result stored on an attempt. */
export const AttemptResultsSchema = z.array(
  z.object({ id: z.string(), correct: z.boolean(), correctAnswer: z.string() }),
);

export const CreateClassSchema = z.object({
  name: NonEmpty.max(ASSIGNMENT_TITLE_MAX_LENGTH),
  level: z.enum(["N5", "N4"]),
});

export const OverrideScoreSchema = z.object({
  attemptId: z.uuid(),
  score: z.number().int().nonnegative().nullable(),
});

/** Second login step: the numeric code from the sign-in email. */
export const VerifyCodeSchema = z.object({
  email: z.email(),
  // Pasted codes may carry spaces, dashes or full-width digits: keep digits only.
  code: z
    .string()
    .transform((v) => v.normalize("NFKC").replace(/\D/gu, ""))
    .pipe(z.string().regex(new RegExp(`^\\d{${OTP_MIN_DIGITS},${OTP_MAX_DIGITS}}$`))),
});
export type VerifyCodeInput = z.infer<typeof VerifyCodeSchema>;

/** Slide or document link shown on a teaching session. */
export const SessionMaterialSchema = z.object({
  id: z.uuid(),
  kind: z.enum(MATERIAL_KINDS),
  title: NonEmpty.max(MATERIAL_TITLE_MAX_LENGTH),
  url: z.url({ protocol: /^https$/u }),
});

/** Teacher's form for one session on the weekly calendar. */
export const ClassSessionFormSchema = z.object({
  classId: z.uuid(),
  lesson: LessonSchema,
  sessionNo: SessionSchema,
  teachDate: z.iso.date(),
  content: z.string().trim().max(SESSION_CONTENT_MAX_LENGTH),
  materials: z.array(SessionMaterialSchema),
});
export type ClassSessionForm = z.infer<typeof ClassSessionFormSchema>;
