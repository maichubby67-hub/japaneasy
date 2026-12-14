export const N5_LESSON_COUNT = 25;
export const N5_FIRST_LESSON = 1;
export const N4_FIRST_LESSON = 26;
export const N4_LAST_LESSON = 50;
export const SESSIONS_PER_LESSON = 2;

export const LIVE_QUIZ_SECONDS = 20;
export const MOCK_STUDENT_ANSWER_INTERVAL_MS = 900;
export const PERCENT = 100;

export const THEMES = ["sakura", "matcha", "lemon", "sora"] as const;
export type ThemeName = (typeof THEMES)[number];
export const DEFAULT_THEME: ThemeName = "sakura";
export const THEME_STORAGE_KEY = "vibecode-theme";
