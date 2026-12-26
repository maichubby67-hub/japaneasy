import type { HomeworkRequest } from "@/domain/homework-api";
import { callFunction } from "@/lib/supabase/functions";

const HOMEWORK_FUNCTION = "homework";

/** Call the `homework` Edge Function with a request it understands. */
export function callHomework<T>(request: HomeworkRequest) {
  return callFunction<T>(HOMEWORK_FUNCTION, request);
}
