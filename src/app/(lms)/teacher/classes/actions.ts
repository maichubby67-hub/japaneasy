"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ROUTES } from "@/constants/routes";
import { LESSONS } from "@/data/lessons";
import { WORKBOOKS } from "@/data/workbooks";
import { CreateClassSchema } from "@/domain/schemas";
import { requireAdmin } from "@/lib/auth";
import { exerciseRows, workbookQuestionRows } from "@/lib/exercises";
import { seedRows } from "@/lib/questions";

export async function createClass(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const parsed = CreateClassSchema.safeParse({
    name: formData.get("name"),
    level: formData.get("level"),
  });
  if (!parsed.success) return;
  await supabase.from("classes").insert(parsed.data);
  revalidatePath(ROUTES.teacherClasses);
}

const SetClassSchema = z.object({ studentId: z.uuid(), classId: z.uuid().or(z.literal("")) });

export async function setStudentClass(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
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
  revalidatePath(ROUTES.teacherClasses);
}

/** Load the lesson content written in the repo into the question bank (idempotent). */
export async function seedQuestionBank(): Promise<void> {
  const { supabase } = await requireAdmin();
  await supabase
    .from("questions")
    .upsert(seedRows(Object.values(LESSONS)), { onConflict: "source_ref" });
  revalidatePath(ROUTES.teacherClasses);
}

/**
 * Load the lesson homework (src/data/workbooks) into the shared exercise bank.
 * Rows are matched by source_ref, so running it again updates them in place and
 * never touches questions already frozen into an assignment or live session.
 */
export async function importWorkbooks(): Promise<void> {
  const { supabase } = await requireAdmin();
  const { data: exercises, error } = await supabase
    .from("exercises")
    .upsert(exerciseRows(WORKBOOKS), { onConflict: "source_ref" })
    .select("id, source_ref");
  if (error) {
    console.error("importWorkbooks: exercises failed", { code: error.code, message: error.message });
    return;
  }
  const idByRef = new Map(exercises.map((e) => [e.source_ref, e.id]));
  const { error: questionError } = await supabase
    .from("questions")
    .upsert(workbookQuestionRows(WORKBOOKS, idByRef), { onConflict: "source_ref" });
  if (questionError) {
    console.error("importWorkbooks: questions failed", { code: questionError.code, message: questionError.message });
  }
  revalidatePath(ROUTES.teacherClasses);
}
