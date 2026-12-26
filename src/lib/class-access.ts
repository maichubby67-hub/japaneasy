import { z } from "zod";
import { ENTERED_AS_STORAGE_KEY } from "@/constants/app";
import { deviceLabel } from "@/domain/class-access";
import type {
  AddStudentsResponse,
  ClassAccessRequest,
  ClassNamesResponse,
  EnterClassResponse,
} from "@/domain/class-access-api";
import { getSupabase } from "@/lib/supabase/client";
import { callFunction, type FunctionResult } from "@/lib/supabase/functions";

const CLASS_ACCESS_FUNCTION = "class-access";

function call<T>(request: ClassAccessRequest): Promise<FunctionResult<T>> {
  return callFunction<T>(CLASS_ACCESS_FUNCTION, request);
}

const EnteredAsSchema = z.object({ level: z.string(), studentId: z.uuid() });
export type EnteredAs = z.infer<typeof EnteredAsSchema>;

/** The class and name this browser last entered with; null when it never did. */
export function rememberedEntry(): EnteredAs | null {
  try {
    return EnteredAsSchema.parse(JSON.parse(localStorage.getItem(ENTERED_AS_STORAGE_KEY) ?? "null"));
  } catch {
    return null;
  }
}

export const loadClassNames = () => call<ClassNamesResponse>({ action: "names" });

/** Sign this browser in as the picked student. */
export async function enterClass(
  { level, studentId }: EnteredAs,
  pin: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const entered = await call<EnterClassResponse>({
    action: "enter",
    studentId,
    pin,
    device: deviceLabel(navigator.userAgent),
  });
  if (!entered.ok) return entered;
  const { error } = await getSupabase().auth.setSession({
    access_token: entered.data.accessToken,
    refresh_token: entered.data.refreshToken,
  });
  if (error) return { ok: false, reason: error.message };
  localStorage.setItem(ENTERED_AS_STORAGE_KEY, JSON.stringify({ level, studentId } satisfies EnteredAs));
  return { ok: true };
}

/** Sign out. A student who entered by name leaves on this browser only, not on their other devices. */
export async function signOut(): Promise<void> {
  const byName = rememberedEntry() !== null;
  if (byName) await call({ action: "leave" });
  await getSupabase().auth.signOut({ scope: byName ? "local" : "global" });
}

export const addStudents = (classId: string, names: string[]) =>
  call<AddStudentsResponse>({ action: "add", classId, names });

export const removeDevices = (classId: string, studentId: string) =>
  call({ action: "remove_devices", classId, studentId });

export const renewPin = (classId: string, studentId: string) => call({ action: "renew_pin", classId, studentId });

export async function setNameLocked(classId: string, studentId: string, locked: boolean): Promise<boolean> {
  const { error } = await getSupabase()
    .from("class_enrollments")
    .update({ locked_at: locked ? new Date().toISOString() : null })
    .eq("class_id", classId)
    .eq("student_id", studentId);
  return !error;
}
