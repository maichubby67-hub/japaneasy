import { FunctionsHttpError } from "@supabase/supabase-js";
import type { FunctionErrorResponse } from "@/domain/homework-api";
import { getSupabase } from "./client";

export type FunctionResult<T> = { ok: true; data: T } | { ok: false; reason: string };

/** Call an Edge Function as the signed-in user; never throws. */
export async function callFunction<T>(name: string, body: object): Promise<FunctionResult<T>> {
  const { data, error } = await getSupabase().functions.invoke<T>(name, { body });
  if (!error && data !== null) return { ok: true, data };
  let reason = error instanceof Error ? error.message : "empty response";
  if (error instanceof FunctionsHttpError) {
    const details = (await error.context.json().catch(() => null)) as FunctionErrorResponse | null;
    reason = details?.error ?? reason;
  }
  console.error(`${name} failed`, { reason });
  return { ok: false, reason };
}
