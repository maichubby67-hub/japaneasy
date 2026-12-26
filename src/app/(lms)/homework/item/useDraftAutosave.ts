import { useCallback, useEffect, useRef, useState } from "react";
import { DRAFT_AUTOSAVE_DELAY_MS } from "@/constants/app";
import type { WorkbookAnswers } from "@/domain/homework-exercises";

export type SaveHomeworkDraft = (input: { assignmentId: string; answers: WorkbookAnswers }) => Promise<{ ok: boolean }>;
export type DraftStatus = "idle" | "saving" | "saved" | "failed";

/**
 * Saves unsubmitted answers once the student pauses, and when the page is left
 * (link, sign-out, tab close). Without `save` (teacher preview) nothing happens.
 */
export function useDraftAutosave(assignmentId: string, save: SaveHomeworkDraft | undefined) {
  const [status, setStatus] = useState<DraftStatus>("idle");
  // Answers waiting to be saved; null when nothing is pending.
  const pending = useRef<WorkbookAnswers | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    const answers = pending.current;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
    if (!save || !answers) return;
    const response = await save({ assignmentId, answers }).catch(() => ({ ok: false }));
    setStatus(response.ok ? "saved" : "failed");
  }, [assignmentId, save]);

  const queue = useCallback(
    (answers: WorkbookAnswers) => {
      if (!save) return;
      // Debounce: save once the student pauses, not on every keystroke.
      if (timer.current) clearTimeout(timer.current);
      pending.current = answers;
      setStatus("saving");
      timer.current = setTimeout(flush, DRAFT_AUTOSAVE_DELAY_MS);
    },
    [flush, save],
  );

  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      void flush();
    };
  }, [flush]);

  return { status, queue, flush };
}
