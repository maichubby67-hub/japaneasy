// Contract between the browser and the `class-access` Edge Function: students
// enter by picking their name, the teacher manages names and devices.
import { z } from "zod";
import { DEVICE_LABEL_MAX_LENGTH, FULL_NAME_MAX_LENGTH, MAX_NAMES_PER_ADD } from "@/constants/app";

/** Join code of a class link; the same rule as the check on classes.join_code. */
export const JoinCodeSchema = z.string().regex(/^[a-z0-9]{8,32}$/u);
export const StudentNameSchema = z.string().trim().min(1).max(FULL_NAME_MAX_LENGTH);

export const ClassAccessRequestSchema = z.discriminatedUnion("action", [
  /** Names to choose from. Anyone holding the class link may ask. */
  z.object({ action: z.literal("names"), code: JoinCodeSchema }),
  /** Sign this browser in as the picked student. */
  z.object({
    action: z.literal("enter"),
    code: JoinCodeSchema,
    studentId: z.uuid(),
    /** Shown to the teacher, e.g. "Chrome, Windows". */
    device: z.string().trim().max(DEVICE_LABEL_MAX_LENGTH),
  }),
  /** Student: this browser is done with the name. */
  z.object({ action: z.literal("leave") }),
  /** Teacher: add students by name. */
  z.object({
    action: z.literal("add"),
    classId: z.uuid(),
    names: z.array(StudentNameSchema).min(1).max(MAX_NAMES_PER_ADD),
  }),
  /** Teacher: take the name away from every device using it. */
  z.object({ action: z.literal("remove_devices"), classId: z.uuid(), studentId: z.uuid() }),
]);
export type ClassAccessRequest = z.input<typeof ClassAccessRequestSchema>;

export interface ClassNamesResponse {
  className: string;
  names: { id: string; name: string; locked: boolean; inUse: boolean }[];
}
/** Tokens for supabase.auth.setSession. */
export interface EnterClassResponse {
  accessToken: string;
  refreshToken: string;
}
export interface AddStudentsResponse {
  added: number;
}

/** Why a request was refused; the page explains the ones a student can meet. */
export const CLASS_ACCESS_ERRORS = {
  unknownClass: "unknown class",
  nameLocked: "name locked",
  notInClass: "not in class",
  notAllowed: "not allowed",
} as const;
