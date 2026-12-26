"use client";

import { notFound, useSearchParams } from "next/navigation";
import { z } from "zod";
import { ID_PARAM } from "@/constants/routes";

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
