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

// Homework assignments and PDF import
export const MIN_CHOICES = 2;
export const MAX_CHOICES = 6;
export const ASSIGNMENT_TITLE_MAX_LENGTH = 120;
export const SESSION_NUMBERS = [1, 2] as const;
export const SKILLS = ["grammar", "kanji", "vocab", "reading", "listening"] as const;
export const FULL_NAME_MAX_LENGTH = 80;
export const APP_LOCALE = "vi-VN";
export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";
