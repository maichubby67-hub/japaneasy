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
/** Bank questions assigned one by one; workbook exercises stay whole. */
export const SINGLE_QUESTION_SOURCES = ["seed", "pdf", "manual"] as const;
/** Homework closes at the end of its due day unless the teacher picks another time. */
export const DEFAULT_DUE_TIME = "23:59";
export const FULL_NAME_MAX_LENGTH = 80;
/** Wait this long after the last answer change before autosaving a homework draft. */
export const DRAFT_AUTOSAVE_DELAY_MS = 1500;
export const APP_LOCALE = "vi-VN";
export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";
/** Vietnam has no daylight saving time, so its offset never changes. */
export const APP_UTC_OFFSET = "+07:00";
export const DAYS_PER_WEEK = 7;
export const SESSION_CONTENT_MAX_LENGTH = 300;
export const MATERIAL_TITLE_MAX_LENGTH = 120;
export const MATERIAL_KINDS = ["slide", "document", "link"] as const;

/** Workbook parts practised after session 1 (grammar + kanji); the rest belong to session 2. */
export const WORKBOOK_KANJI_PART = "kj";
export const WORKBOOK_SESSION_ONE_PARTS: ReadonlySet<string> = new Set(["renshuu", "rb", WORKBOOK_KANJI_PART]);

// Progress by teaching session
/** A grammar point the class answers below this accuracy is marked for review. */
export const REVIEW_BELOW_PERCENT = 70;
export const HARD_QUESTIONS_SHOWN = 4;
export const SESSIONS_PER_PAGE = 12;
/** Session results are stored this long after the last deadline. */
export const FREEZE_DELAY_MS = 24 * 60 * 60 * 1000;
/** Supabase returns at most this many rows per request. */
export const DB_PAGE_ROWS = 1000;

/** Choices with more characters than this get a line of their own. */
export const LONG_CHOICE_LENGTH = 14;

// Entering a class by picking a name (no email)
/** Students without an email get an address here that can never receive mail (RFC 2606). */
export const STUDENT_EMAIL_DOMAIN = "hocvien.invalid";
export const MAX_NAMES_PER_ADD = 40;
export const DEVICE_LABEL_MAX_LENGTH = 60;
/** Digits of a student's private code; the same rule as the check on student_pins.pin. */
export const PIN_LENGTH = 4;
/** Wrong codes allowed before the name closes for PIN_WAIT_MINUTES; after that every wrong code closes it again. */
export const PIN_FREE_TRIES = 5;
export const PIN_WAIT_MINUTES = 15;
/** localStorage key: the class and name this browser last entered with, to pick them again. */
export const ENTERED_AS_STORAGE_KEY = "japaneasy.entered-as";

// Live classroom
/** A student's page reports back this often; the teacher's page refreshes this often. */
export const LIVE_STUDENT_POLL_MS = 10_000;
export const LIVE_TEACHER_POLL_MS = 5_000;
/** Used instead while the realtime channel is down. */
export const LIVE_FALLBACK_POLL_MS = 2_000;
/** A student not heard from for this long counts as disconnected (two missed reports). */
export const LIVE_PRESENT_WITHIN = "25 seconds";
/** From this many students on, the name boxes get smaller so the whole class stays on screen. */
export const LIVE_COMPACT_FROM = 18;
/** How often a student's other pages look for a class that has started. */
export const LIVE_LOOKUP_MS = 15_000;
/** An answer that could not be sent is tried again this many times; the server stores it once. */
export const LIVE_SUBMIT_RETRIES = 4;
export const LIVE_ANSWER_MAX_BOXES = 20;
export const LIVE_ANSWER_MAX_LENGTH = 300;

// Homework files uploaded by the teacher (md, json or zip)
export const WORKBOOK_FILE_ACCEPT = ".md,.markdown,.json,.zip";
export const WORKBOOK_FILE_MAX_MB = 30;
/** Public bucket; its name also starts the path of every uploaded picture. */
export const WORKBOOK_IMAGE_BUCKET = "workbook-images";
/** Picture types the bucket accepts, by file extension. */
export const IMAGE_MIME_TYPES: Readonly<Record<string, string>> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};
/** Word dictionary of the tokenizer, copied into /public by scripts/copy-dictionary.mjs. */
export const DICTIONARY_PATH = "/kuromoji/";

// PDF import
export const PDF_MAX_MB = 30;
export const BYTES_PER_MB = 1024 * 1024;
export const PDF_BUCKET = "pdf-imports";
/** Below this many text characters per page, a PDF is treated as a scan. */
export const MIN_TEXT_CHARS_PER_PAGE = 40;
/** How long the AI service may use the signed link to the uploaded PDF. */
export const PDF_SIGNED_URL_SECONDS = 300;
export const AI_EXTRACTION_MODEL = "claude-opus-5-5";
export const AI_EXTRACTION_MAX_TOKENS = 32000;
/** Supabase email OTP codes are 6 digits by default (configurable up to 10). */
export const OTP_MIN_DIGITS = 6;
export const OTP_MAX_DIGITS = 10;

// V1 exams (backend-free: answer keys bundled, graded in the browser)
export const USERNAME_MIN_LENGTH = 2;
export const USERNAME_MAX_LENGTH = 30;
/** Final exam score is shown on the Vietnamese 10-point scale. */
export const EXAM_SCORE_SCALE = 10;
export const EXAM_SCORE_DECIMALS = 1;
/** localStorage keys for the V1 exam flow. */
export const EXAM_STORAGE_KEYS = {
  username: "japaneasy.v1.username",
  results: "japaneasy.v1.results",
  /** Unsubmitted answers: `${draftPrefix}${username}:${resultId}`. */
  draftPrefix: "japaneasy.v1.draft:",
  /** Palette the student picked on this device (one of PALETTES). */
  palette: "japaneasy.v1.palette",
  /** Palette of the teacher pages on this device (one of PALETTES). */
  teacherPalette: "japaneasy.v1.palette.teacher",
} as const;
/** Palettes to choose from on every page; CSS lives under data-theme="hoa-<id>". */
export const PALETTES = ["cottage", "sakura", "blossom", "gingham", "vine", "meadow", "dots", "slate", "mono"] as const;
export type Palette = (typeof PALETTES)[number];
/** The house of the Sylvanian friends, the mascots of the class. */
export const DEFAULT_PALETTE: Palette = "cottage";
export const EXAM_THEME_PREFIX = "hoa-";

// Google Calendar (read by the `calendar-sync` Edge Function)
/** Supabase secret holding the calendar's private iCal address. Never sent to the browser. */
export const CALENDAR_SECRET_NAME = "GOOGLE_CALENDAR_ICS_URL";
export const CALENDAR_HOST = "calendar.google.com";
export const CALENDAR_FETCH_TIMEOUT_MS = 10_000;
/** Repeating events are expanded this far past today. */
export const CALENDAR_DAYS_AHEAD = 180;
/** Stops a repeating event that started long ago from expanding without end. */
export const CALENDAR_MAX_REPEATS = 1000;
/** The teacher page reads Google Calendar again after this long. */
export const CALENDAR_SYNC_INTERVAL_MS = 5 * 60 * 1000;
