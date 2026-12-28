export const N5_LESSON_COUNT = 25;
export const N5_FIRST_LESSON = 1;
export const N4_FIRST_LESSON = 26;
export const N4_LAST_LESSON = 50;
export const SESSIONS_PER_LESSON = 2;
/** The course plans put a review after every fifth lesson... */
export const LESSONS_PER_REVIEW = 5;
/** ...and, for N4, the midterm and the final exam after these lessons. */
export const COURSE_EXAMS_AFTER: ReadonlySet<number> = new Set([40, N4_LAST_LESSON]);

export const LIVE_QUIZ_SECONDS = 20;
export const MOCK_STUDENT_ANSWER_INTERVAL_MS = 900;
export const PERCENT = 100;

export const THEMES = ["sakura", "matcha", "lemon", "sora"] as const;
export type ThemeName = (typeof THEMES)[number];
export const DEFAULT_THEME: ThemeName = "sakura";
/** Keeps the old site name: renaming the key would lose the theme people already picked. */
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
/** The words of the lesson as exercises by word type; it comes with the flashcards. */
export const WORKBOOK_VOCAB_PART = "tv";
/** Romaji below the text helps beginners up to this lesson (the teacher's rule). */
export const LAST_ROMAJI_LESSON = 8;
/** Options of a multiple-choice flashcard question. */
export const FLASHCARD_CHOICES = 4;
/** Kana a word may have before the front of its card uses the smaller type. */
export const LONG_WORD_LENGTH = 8;
/** How far a card is dragged before it counts as a swipe, and how little still counts as a tap. */
export const FLASHCARD_SWIPE_PX = 90;
export const FLASHCARD_TAP_PX = 8;
/** How long a swiped card takes to leave (the transition in globals.css). */
export const FLASHCARD_LEAVE_MS = 220;
/** Progress is saved once the student pauses this long, so quick swiping sends one request. */
export const FLASHCARD_SAVE_DELAY_MS = 1500;
export const WORKBOOK_SESSION_ONE_PARTS: ReadonlySet<string> = new Set([
  WORKBOOK_VOCAB_PART,
  "renshuu",
  "rb",
  WORKBOOK_KANJI_PART,
]);

// Progress by teaching session
/** A grammar point the class answers below this accuracy is marked for review. */
export const REVIEW_BELOW_PERCENT = 70;
export const HARD_QUESTIONS_SHOWN = 4;
export const SESSIONS_PER_PAGE = 12;
/** Session results are stored this long after the last deadline. */
export const FREEZE_DELAY_MS = 24 * 60 * 60 * 1000;
/** Supabase returns at most this many rows per request. */
export const DB_PAGE_ROWS = 1000;

/** Choices with more characters than this (readings not counted) get a line of their own. */
export const LONG_CHOICE_LENGTH = 10;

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

// PDF import
export const PDF_MAX_MB = 30;
export const BYTES_PER_MB = 1024 * 1024;
export const PDF_BUCKET = "pdf-imports";
/** Private storage of the textbook pictures used in lesson homework. */
export const WORKBOOK_IMAGE_BUCKET = "workbook-images";
/** Lessons sent to the database in one request. */
export const WORKBOOK_UPLOAD_BATCH = 10;
/** Start of every picture path inside a workbook file; the rest is the path in the bucket. */
export const WORKBOOK_IMAGE_PREFIX = "/workbooks/";
/** How long an opened picture link works, and how long the page keeps using it. */
export const WORKBOOK_IMAGE_LINK_SECONDS = 6 * 60 * 60;
export const WORKBOOK_IMAGE_STALE_MS = 5 * 60 * 60 * 1000;
/** Below this many text characters per page, a PDF is treated as a scan. */
export const MIN_TEXT_CHARS_PER_PAGE = 40;
/** How long the AI service may use the signed link to the uploaded PDF. */
export const PDF_SIGNED_URL_SECONDS = 300;
export const AI_EXTRACTION_MODEL = "claude-opus-5-5";
export const AI_EXTRACTION_MAX_TOKENS = 32000;
/** Supabase email OTP codes are 6 digits by default (configurable up to 10). */
export const OTP_MIN_DIGITS = 6;
export const OTP_MAX_DIGITS = 10;

// Practice exams (answer keys bundled, graded in the browser)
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
  /** A flashcard exercise left halfway: `${flashcardQuizPrefix}${studentId}:${workbookId}`. */
  flashcardQuizPrefix: "japaneasy.v1.flashcard-quiz:",
  /** Palette the student picked on this device (one of PALETTES). */
  palette: "japaneasy.v1.palette",
  /** Palette of the teacher pages on this device (one of PALETTES). */
  teacherPalette: "japaneasy.v1.palette.teacher",
} as const;

/** Palettes to choose from on every page; CSS lives under data-theme="hoa-<id>". */
export const PALETTES = ["cottage", "sakura", "blossom", "gingham", "vine", "meadow", "dots", "slate", "mono"] as const;
export type Palette = (typeof PALETTES)[number];
/** Plain black and white until someone picks a palette (owner decision, 2026-12-28). */
export const DEFAULT_PALETTE: Palette = "mono";
/** Their house: the only palette where the Sylvanian friends move about the pages (owner decision, 2026-12-28). */
export const FRIENDS_PALETTE: Palette = "cottage";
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
