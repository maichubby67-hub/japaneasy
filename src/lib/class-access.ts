import { CLASS_CODE_LENGTH, CLASS_CODE_STORAGE_KEY } from "@/constants/app";
import { ROUTES } from "@/constants/routes";
import { deviceLabel } from "@/domain/class-access";
import {
  JoinCodeSchema,
  type AddStudentsResponse,
  type ClassAccessRequest,
  type ClassNamesResponse,
  type EnterClassResponse,
} from "@/domain/class-access-api";
import { withBasePath } from "@/lib/base-path";
import { getSupabase } from "@/lib/supabase/client";
import { callFunction, type FunctionResult } from "@/lib/supabase/functions";

const CLASS_ACCESS_FUNCTION = "class-access";

function call<T>(request: ClassAccessRequest): Promise<FunctionResult<T>> {
  return callFunction<T>(CLASS_ACCESS_FUNCTION, request);
}

/** Class link this browser last entered with; null when it never did. */
export function rememberedClassCode(): string | null {
  const code = JoinCodeSchema.safeParse(localStorage.getItem(CLASS_CODE_STORAGE_KEY));
  return code.success ? code.data : null;
}

export const loadClassNames = (code: string) => call<ClassNamesResponse>({ action: "names", code });

/** Sign this browser in as the picked student. */
export async function enterClass(code: string, studentId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const entered = await call<EnterClassResponse>({
    action: "enter",
    code,
    studentId,
    device: deviceLabel(navigator.userAgent),
  });
  if (!entered.ok) return entered;
  const { error } = await getSupabase().auth.setSession({
    access_token: entered.data.accessToken,
    refresh_token: entered.data.refreshToken,
  });
  if (error) return { ok: false, reason: error.message };
  localStorage.setItem(CLASS_CODE_STORAGE_KEY, code);
  return { ok: true };
}

/** Sign out. A student who entered by name leaves on this browser only, not on their other devices. */
export async function signOut(): Promise<void> {
  const byName = rememberedClassCode() !== null;
  if (byName) await call({ action: "leave" });
  await getSupabase().auth.signOut({ scope: byName ? "local" : "global" });
}

export const addStudents = (classId: string, names: string[]) =>
  call<AddStudentsResponse>({ action: "add", classId, names });

export const removeDevices = (classId: string, studentId: string) =>
  call({ action: "remove_devices", classId, studentId });

/** The full link to send to the class. */
export function classLink(code: string): string {
  const [path, query] = ROUTES.classEntry(code).split("?");
  return `${window.location.origin}${withBasePath(path)}/?${query}`;
}

/** A new random code retires the old link; students already inside are not affected. */
export async function renewClassLink(classId: string): Promise<boolean> {
  const code = crypto.randomUUID().replaceAll("-", "").slice(0, CLASS_CODE_LENGTH);
  const { error } = await getSupabase().from("classes").update({ join_code: code }).eq("id", classId);
  return !error;
}

export async function setNameLocked(classId: string, studentId: string, locked: boolean): Promise<boolean> {
  const { error } = await getSupabase()
    .from("class_enrollments")
    .update({ locked_at: locked ? new Date().toISOString() : null })
    .eq("class_id", classId)
    .eq("student_id", studentId);
  return !error;
}
