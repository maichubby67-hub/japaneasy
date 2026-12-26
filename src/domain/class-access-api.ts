// Contract between the browser and the `class-access` Edge Function: students
// enter by picking their name, the teacher manages names and devices.
import { z } from "zod";
import { DEVICE_LABEL_MAX_LENGTH, FULL_NAME_MAX_LENGTH, MAX_NAMES_PER_ADD, PIN_LENGTH } from "@/constants/app";

export const PinSchema = z.string().regex(new RegExp(`^\\d{${PIN_LENGTH}}$`, "u"));
export const StudentNameSchema = z.string().trim().min(1).max(FULL_NAME_MAX_LENGTH);

export const ClassAccessRequestSchema = z.discriminatedUnion("action", [
  /** Names to choose from. Anyone may ask: the front page shows them (owner's decision). */
  z.object({ action: z.literal("names") }),
  /** Sign this browser in as the picked student, who proves it with their private code. */
  z.object({
    action: z.literal("enter"),
    studentId: z.uuid(),
    pin: PinSchema,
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
  /** Teacher: give the student a new code, for one who forgot it or typed it wrong too often. */
  z.object({ action: z.literal("renew_pin"), classId: z.uuid(), studentId: z.uuid() }),
]);
export type ClassAccessRequest = z.input<typeof ClassAccessRequestSchema>;

export interface ClassNamesResponse {
  /** One class per level. */
  classes: { level: string; names: { id: string; name: string; locked: boolean }[] }[];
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
  nameLocked: "name locked",
  wrongPin: "wrong pin",
  tooManyTries: "too many tries",
  notInClass: "not in class",
  notAllowed: "not allowed",
} as const;
