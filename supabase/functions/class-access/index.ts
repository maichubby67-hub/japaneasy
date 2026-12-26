// Entering a class by picking a name, and the teacher's control over names and
// devices. Students have no email or password: a short private code proves the
// name is theirs, and the server signs them in.
// Deployed without the platform's JWT check, because students are not signed in
// yet when they pick a name; withSupabase checks every caller instead.
// Deployed code is the bundle made by `npm run build:functions`.
import type { SupabaseClient } from "@supabase/supabase-js";
import { withSupabase } from "@supabase/server";
import { PIN_FREE_TRIES, PIN_WAIT_MINUTES } from "@/constants/app";
import { newNames, studentEmail } from "@/domain/class-access";
import {
  CLASS_ACCESS_ERRORS,
  ClassAccessRequestSchema,
  type AddStudentsResponse,
  type ClassNamesResponse,
  type EnterClassResponse,
} from "@/domain/class-access-api";
import { mainClasses } from "@/domain/workbook";
import type { FunctionErrorResponse } from "@/domain/homework-api";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
const STATUS = { badRequest: 400, forbidden: 403, serverError: 500 } as const;

function fail(status: number, error: string) {
  return Response.json({ error } satisfies FunctionErrorResponse, { status });
}

async function loadClasses(admin: Client) {
  const { data } = await admin.from("classes").select("id, level").order("created_at").throwOnError();
  return Promise.all(mainClasses(data).map(async (c) => ({ ...c, roster: await loadRoster(admin, c.id) })));
}

/** Students enrolled now. Only the student role: picking a name never opens a teacher account. */
async function loadRoster(admin: Client, classId: string) {
  const { data: enrollments } = await admin
    .from("class_enrollments")
    .select("student_id, locked_at")
    .eq("class_id", classId)
    .is("left_at", null)
    .throwOnError();
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name, email")
    .in("id", enrollments.map((e) => e.student_id))
    .eq("role", "student")
    .order("full_name")
    .throwOnError();
  const lockedIds = new Set(enrollments.flatMap((e) => (e.locked_at ? [e.student_id] : [])));
  return profiles.map((p) => ({ id: p.id, name: p.full_name, email: p.email, locked: lockedIds.has(p.id) }));
}

async function listNames(admin: Client) {
  const classes = await loadClasses(admin);
  return Response.json({
    classes: classes.map(({ level, roster }) => ({
      level,
      names: roster.map(({ id, name, locked }) => ({ id, name, locked })),
    })),
  } satisfies ClassNamesResponse);
}

const PIN_ERRORS = { wrong: CLASS_ACCESS_ERRORS.wrongPin, locked: CLASS_ACCESS_ERRORS.tooManyTries } as const;

/** The login this access token belongs to (its session_id claim). */
function sessionIdOf(accessToken: string): string {
  const payload = accessToken.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
  return JSON.parse(atob(payload)).session_id;
}

async function enter(admin: Client, visitor: Client, input: { studentId: string; pin: string; device: string }) {
  const student = (await loadClasses(admin))
    .flatMap((c) => c.roster.map((s) => ({ ...s, classId: c.id })))
    .find((s) => s.id === input.studentId);
  if (!student) return fail(STATUS.forbidden, CLASS_ACCESS_ERRORS.notInClass);
  if (student.locked) return fail(STATUS.forbidden, CLASS_ACCESS_ERRORS.nameLocked);
  const { data: check } = await admin
    .rpc("check_student_pin", {
      p_student: student.id,
      p_pin: input.pin,
      p_free_tries: PIN_FREE_TRIES,
      p_wait: `${PIN_WAIT_MINUTES} minutes`,
    })
    .throwOnError();
  if (check !== "ok") return fail(STATUS.forbidden, PIN_ERRORS[check]);

  // A one-time login token made and used here: no email is sent.
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email: student.email });
  if (link.error) throw link.error;
  const login = await visitor.auth.verifyOtp({ token_hash: link.data.properties.hashed_token, type: "email" });
  if (login.error) throw login.error;
  const { session } = login.data;
  if (!session) throw new Error("no session");

  // Without its device row the teacher could not remove this login, so it is never handed out.
  await admin
    .from("student_devices")
    .insert({
      student_id: student.id,
      class_id: student.classId,
      auth_session_id: sessionIdOf(session.access_token),
      label: input.device,
    })
    .throwOnError();
  return Response.json({
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
  } satisfies EnterClassResponse);
}

async function addStudents(admin: Client, classId: string, typed: string[]) {
  const roster = await loadRoster(admin, classId);
  const names = newNames(typed, roster.map((s) => s.name));
  for (const name of names) {
    const { data, error } = await admin.auth.admin.createUser({
      email: studentEmail(crypto.randomUUID()),
      email_confirm: true,
      user_metadata: { full_name: name },
    });
    if (error) throw error;
    // The profile comes from a trigger on auth.users; its class adds the enrollment.
    await admin.from("profiles").update({ class_id: classId }).eq("id", data.user.id).throwOnError();
  }
  return Response.json({ added: names.length } satisfies AddStudentsResponse);
}

const handler = {
  fetch: withSupabase<Database>({ auth: ["user", "publishable"] }, async (request, context) => {
    const { supabase, supabaseAdmin: admin, userClaims, jwtClaims } = context;
    const parsed = ClassAccessRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail(STATUS.badRequest, "invalid request");
    const input = parsed.data;
    try {
      if (input.action === "names") return await listNames(admin);
      if (input.action === "enter") return await enter(admin, supabase, input);

      if (!userClaims) return fail(STATUS.forbidden, CLASS_ACCESS_ERRORS.notAllowed);
      const now = new Date().toISOString();
      if (input.action === "leave") {
        await admin
          .from("student_devices")
          .update({ revoked_at: now })
          .eq("auth_session_id", String(jwtClaims?.session_id))
          .is("revoked_at", null)
          .throwOnError();
        return Response.json({});
      }

      const { data: allowed } = await supabase.rpc("teaches_class", { p_class: input.classId }).throwOnError();
      if (!allowed) return fail(STATUS.forbidden, CLASS_ACCESS_ERRORS.notAllowed);
      if (input.action === "add") return await addStudents(admin, input.classId, input.names);
      if (input.action === "renew_pin") {
        // The class was checked above; the student must be in it.
        const student = (await loadRoster(admin, input.classId)).find((s) => s.id === input.studentId);
        if (!student) return fail(STATUS.forbidden, CLASS_ACCESS_ERRORS.notInClass);
        await admin.rpc("renew_student_pin", { p_student: student.id }).throwOnError();
        return Response.json({});
      }
      await admin
        .from("student_devices")
        .update({ revoked_at: now })
        .eq("class_id", input.classId)
        .eq("student_id", input.studentId)
        .is("revoked_at", null)
        .throwOnError();
      return Response.json({});
    } catch (error) {
      console.error("class-access failed", { action: input.action, error });
      return fail(STATUS.serverError, "class access unavailable");
    }
  }),
};

export default handler;
