"use client";

import { useSyncExternalStore } from "react";
import { EXAM_STORAGE_KEYS } from "@/constants/app";
import {
  parseStoredResults,
  parseStoredUsername,
  reassignResults,
  type ExamResult,
} from "@/domain/exams";
import { parseDraft, type WorkbookAnswer } from "@/domain/workbook";

/** What the V1 exam flow keeps in this browser. */
export interface ExamStoreState {
  /** Name typed on this browser before the class login existed; gone once adopted. */
  username: string | null;
  results: ExamResult[];
}

const listeners = new Set<() => void>();
let cache: { rawUser: string | null; rawResults: string | null; state: ExamStoreState } | null =
  null;

function notify() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keep tabs in sync when another tab logs in, out, or submits.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getSnapshot(): ExamStoreState {
  const rawUser = localStorage.getItem(EXAM_STORAGE_KEYS.username);
  const rawResults = localStorage.getItem(EXAM_STORAGE_KEYS.results);
  if (!cache || cache.rawUser !== rawUser || cache.rawResults !== rawResults) {
    cache = {
      rawUser,
      rawResults,
      state: {
        username: parseStoredUsername(rawUser),
        results: parseStoredResults(rawResults),
      },
    };
  }
  return cache.state;
}

/** Nothing is known on the server; the page shows a loading state. */
function getServerSnapshot(): ExamStoreState | null {
  return null;
}

/** Live view of the stored username and results; null until hydrated. */
export function useExamStore(): ExamStoreState | null {
  return useSyncExternalStore<ExamStoreState | null>(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * The first student to sign in on this browser keeps the results and drafts
 * saved here under the typed username of older versions.
 */
export function adoptUsername(username: string, profileId: string) {
  const { username: key, results, draftPrefix } = EXAM_STORAGE_KEYS;
  const own = parseStoredResults(localStorage.getItem(results));
  localStorage.setItem(results, JSON.stringify(reassignResults(own, username, profileId)));
  const from = `${draftPrefix}${username}:`;
  for (const old of Object.keys(localStorage).filter((k) => k.startsWith(from))) {
    localStorage.setItem(`${draftPrefix}${profileId}:${old.slice(from.length)}`, localStorage.getItem(old) ?? "");
    localStorage.removeItem(old);
  }
  localStorage.removeItem(key);
  notify();
}

export function saveResult(result: ExamResult) {
  const results = parseStoredResults(localStorage.getItem(EXAM_STORAGE_KEYS.results));
  localStorage.setItem(EXAM_STORAGE_KEYS.results, JSON.stringify([...results, result]));
  notify();
}

function draftKey(username: string, resultId: string) {
  return `${EXAM_STORAGE_KEYS.draftPrefix}${username}:${resultId}`;
}

/** Unsubmitted workbook answers for one user and part. */
export function loadDraft(username: string, resultId: string): Record<string, WorkbookAnswer> {
  return parseDraft(localStorage.getItem(draftKey(username, resultId)));
}

export function saveDraft(
  username: string,
  resultId: string,
  answers: Record<string, WorkbookAnswer>,
) {
  localStorage.setItem(draftKey(username, resultId), JSON.stringify(answers));
}

export function clearDraft(username: string, resultId: string) {
  localStorage.removeItem(draftKey(username, resultId));
}
