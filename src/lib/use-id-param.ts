"use client";

import { notFound, useSearchParams } from "next/navigation";
import { z } from "zod";
import { CLASS_CODE_PARAM, ID_PARAM, LESSON_PARAM, PART_PARAM } from "@/constants/routes";
import { JoinCodeSchema } from "@/domain/class-access-api";
import { LessonSchema } from "@/domain/schemas";

/** The row a detail page shows, from its URL; anything but a valid id is "not found". */
export function useIdParam(): string {
  const id = z.uuid().safeParse(useSearchParams().get(ID_PARAM));
  if (!id.success) notFound();
  return id.data;
}

/** For forms that may be opened from a row: its id, or null when there is none. */
export function useOptionalIdParam(): string | null {
  const id = z.uuid().safeParse(useSearchParams().get(ID_PARAM));
  return id.success ? id.data : null;
}

/** The lesson a page was opened on, or null when the URL has none. */
export function useOptionalLessonParam(): number | null {
  const lesson = z.coerce.number().pipe(LessonSchema).safeParse(useSearchParams().get(LESSON_PARAM));
  return lesson.success ? lesson.data : null;
}

/** The workbook part a homework form was opened with, e.g. "bai-26/rb". */
export function useOptionalPartParam(): string | null {
  return useSearchParams().get(PART_PARAM);
}

/** The join code in a class link, or null when it is missing or mistyped. */
export function useOptionalClassCodeParam(): string | null {
  const code = JoinCodeSchema.safeParse(useSearchParams().get(CLASS_CODE_PARAM));
  return code.success ? code.data : null;
}
