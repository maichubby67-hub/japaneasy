import { z } from "zod";
import { StudentNameSchema } from "@/domain/class-access-api";
import { CreateClassSchema } from "@/domain/schemas";
import { seedRows } from "@/lib/questions";
import { getSupabase } from "@/lib/supabase/client";

export async function createClass(formData: FormData): Promise<void> {
  const supabase = getSupabase();
  const parsed = CreateClassSchema.safeParse({
    name: formData.get("level"),
    level: formData.get("level"),
  });
  if (!parsed.success) return;
  await supabase.from("classes").insert(parsed.data);
}

const SetClassSchema = z.object({ studentId: z.uuid(), classId: z.uuid().or(z.literal("")) });

export async function setStudentClass(formData: FormData): Promise<void> {
  const supabase = getSupabase();
  const parsed = SetClassSchema.safeParse({
    studentId: formData.get("studentId"),
    classId: formData.get("classId"),
  });
  if (!parsed.success) return;
  await supabase
    .from("profiles")
    .update({ class_id: parsed.data.classId || null })
    .eq("id", parsed.data.studentId)
    .eq("role", "student");
}

const RenameSchema = z.object({ studentId: z.uuid(), name: StudentNameSchema });

export async function renameStudent(studentId: string, name: string): Promise<boolean> {
  const parsed = RenameSchema.safeParse({ studentId, name });
  if (!parsed.success) return false;
  const { error } = await getSupabase()
    .from("profiles")
    .update({ full_name: parsed.data.name })
    .eq("id", parsed.data.studentId)
    .eq("role", "student");
  return !error;
}

/** The student keeps their work but no longer sees the class; the enrollment row stays as history. */
export async function removeFromClass(studentId: string): Promise<boolean> {
  const { error } = await getSupabase()
    .from("profiles")
    .update({ class_id: null })
    .eq("id", studentId)
    .eq("role", "student");
  return !error;
}

/** Load the lesson content written in the repo into the question bank (idempotent). */
export async function seedQuestionBank(): Promise<void> {
  const { LESSONS } = await import("@/data/lessons");
  const supabase = getSupabase();
  await supabase
    .from("questions")
    .upsert(seedRows(Object.values(LESSONS)), { onConflict: "source_ref" });
}
