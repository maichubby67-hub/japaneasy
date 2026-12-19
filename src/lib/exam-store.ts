"use client";

import { useSyncExternalStore } from "react";
import { EXAM_STORAGE_KEYS } from "@/constants/app";
import {
  parseStoredResults,
  parseStoredUsername,
  type ExamResult,
} from "@/domain/exams";

/** What the V1 exam flow keeps in this browser. */
export interface ExamStoreState {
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

export function signIn(username: string) {
  localStorage.setItem(EXAM_STORAGE_KEYS.username, username);
  notify();
}

export function signOut() {
  localStorage.removeItem(EXAM_STORAGE_KEYS.username);
  notify();
}

export function saveResult(result: ExamResult) {
  const results = parseStoredResults(localStorage.getItem(EXAM_STORAGE_KEYS.results));
  localStorage.setItem(EXAM_STORAGE_KEYS.results, JSON.stringify([...results, result]));
  notify();
}
