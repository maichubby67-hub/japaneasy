# Project Instructions - Vibecode LMS

Single Source of Truth: `INSTRUCTIONS.md` is the shared instruction file for all AI coding agents. `AGENTS.md` (Antigravity) and `CLAUDE.md` (Claude Code) only include this file. Never duplicate rules across `AGENTS.md` and `CLAUDE.md`.

## Project Context

- Private, free, internal LMS for my own Japanese classes (JLPT N5 and N4, textbook: Minna no Nihongo).
- Roles: `admin` (the teacher, me) and `student`. All students are adults (18+). Students mainly use laptops.
- Stack: Next.js (App Router, TypeScript) + Tailwind + shadcn/ui, Supabase (Postgres, Auth, RLS, Realtime, Storage, Edge Functions), GitHub Pages (static export), Resend (email).
- UI language: Vietnamese, with Japanese learning content. Code language: English only (see Code & Language Style).

## Domain Rules (Single Source of Truth for Business Logic)

- N5 = Minna lessons 1-25. N4 = Minna lessons 26-50.
- Each lesson has 2 sessions: session 1 = grammar + kanji, session 2 = listening + reading + other skills.
- Course progress (dashboard "progress to N5/N4") is schedule-based: `lessons whose scheduled sessions have both taken place (date <= today) / 25`. It does NOT depend on student homework.
- Lesson completion (per student): a lesson is "completed" when the student has submitted 100% of the exercises assigned for that lesson. Answers do not need to be correct.
- Instant feedback: when a student submits an exercise, the server grades it immediately and returns the score, which answers were right or wrong, and the correct answers. The score is stored in `attempts` and counts toward the student's accuracy, not toward lesson completion.
- Deadline: the due date of a homework assignment. The student dashboard shows the nearest upcoming homework deadline.
- In-class live quiz, two modes picked when the class is opened. Self-paced (default; owner decision, 2026-12-28): every student does all the picked exercises alone and hands them in one by one; right, wrong and the key show only once the teacher reveals them, which also stops late submissions. Guided: teacher opens a question, students answer, teacher closes it and reveals the answer. The teacher console shows who was right or wrong.
- All formulas above live in one module (e.g. `src/domain/progress.ts`) with unit tests. Never re-implement them inline in components.

## Git Workflow Rules

- Work directly on the existing `main` branch.
- Do not create new branches unless I explicitly ask.
- Do not create pull requests unless I explicitly ask.
- Do not merge branches unless I explicitly ask.
- Do not rename branches or change remote settings.
- Do not run GitHub PR workflows.
- Pushing to `main` deploys to production on GitHub Pages (`.github/workflows/deploy.yml`) within a few minutes. Students may be in class. Never push while I say a class is running, and never push a change that has not passed `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

## Commit & Push Rules

- When done with a task, run tests and checks, commit directly on `main`, and push (`git push origin HEAD:main`).
- Do not wait for the user to ask; a task is not done until it is committed and pushed.
- If tests or checks fail, fix them first, or report the failure instead of pushing broken code.
- Keep commits small, focused, and meaningful.
- Use clear conventional commit messages (`feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`, `test: ...`).

## Semantic Versioning & Release Rules

- Format: `MAJOR.MINOR.PATCH`, git tag `vX.Y.Z`.
  - MAJOR: breaking changes, a database schema change that needs data migration, core architecture rewrite, full UI overhaul.
  - MINOR: new features, new exercise types, new screens or tools that do not break existing ones (`feat: ...`).
  - PATCH: bug fixes, performance, small UI/UX tweaks, audio fixes (`fix`, `perf`, `style`, `refactor`).
- `package.json` `version` is the single source of truth. Bump it only with `npm version [patch|minor|major] --no-git-tag-version`, then commit. The footer badge reads the version from `package.json` at build time. Do not hand-edit version numbers anywhere else.
- Next.js hashes static assets automatically. Do not add manual `?v=` cache-busters.

### Release Tag Procedure

After checks pass and the commit is on `main`:

1. Create an annotated tag with detailed release notes, 100% in English, never a generic message such as `"Release vX.Y.Z"` or `"update"`:

```
git tag -a vX.Y.Z -m "Release vX.Y.Z: <Concise summary in English>" \
  -m "- <Detailed change 1: new feature / fix>
- <Detailed change 2: UI/UX improvement>
- <Detailed change 3: data logic / migration / test coverage>"
```

2. Push commit and tag:

```
git push origin HEAD:main
git push origin vX.Y.Z
```

## Dangerous Commands

Before running any of these, stop and ask me first:

- `git reset`, `git rebase`, `git clean`, `git checkout`, `git restore`, `git push --force`
- `supabase db push` or any migration against the production project
- `supabase db reset`, `DROP TABLE`, `TRUNCATE`, `DELETE` without a `WHERE`, or any SQL that deletes or rewrites student data
- Disabling or loosening an RLS policy
- Any command that may delete files, rewrite history, or discard local changes

## Development Style

- Make changes directly in the current working tree.
- Keep edits simple and incremental.
- Do not rewrite the whole project unless I explicitly ask.
- Follow the existing code style and file structure.
- After finishing: run checks, commit and push to `main`, and keep the final summary to 1-2 sentences (at most 3 lines).

## Architecture-First Workflow (Strict 3-Step Development)

For any new feature or component:

1. Architectural consulting, no code yet. Explain where data is stored (which Supabase table), who can read and write it (RLS), which component owns state, and the data flow from UI to DB. Present at least 2 options with trade-offs and wait for my choice.
2. Interface & data contract first. Define the SQL migration and the TypeScript types (generated with `supabase gen types`) plus any Zod schemas before writing logic. Explain each field. Wait for my sign-off.
3. Incremental implementation & diff review. One core module or one component per step. Explain non-trivial logic (grading rules, progress formulas, realtime state machines). Never modify multiple unrelated files at once.

Human-in-the-loop: present the plan or diff first, offer clickable approval options, and wait for my selection before modifying files.

## Supabase & Security Rules

- Every table has RLS enabled in the same migration that creates it. Students can only read and write their own rows; only `admin` can read all students.
- All schema changes are SQL files in `supabase/migrations/`. Never change the schema through the dashboard.
- Never expose the `service_role` key to the browser. The site is static files, so all server-only code lives in Supabase Edge Functions (`supabase/functions/`).
- Correct answers are never sent to the client before the student submits. Grading runs on the server.
- Live quiz uses Supabase Realtime channels per session; answer submission is still written to the `attempts` table on the server.
- Collect only name, email and class. No birth date, phone number or address.

## Japanese Content Rules

- Store vocabulary as structured fields (`word`, `kana`, `kanji`, `han_viet`, `meaning_vi`, `example`, `image_url`, `audio_url`). Never store furigana as pre-rendered HTML; render it with `<ruby>` from the data.
- Fill-in answers: normalize before grading (trim, full-width/half-width, romaji to kana with `wanakana`). Each question stores a list of accepted answers; the teacher can override a grade manually.
- Word segmentation and readings: use `kuromoji` (or a maintained equivalent). Do not hand-roll a tokenizer.
- Copyright: do not copy textbook exercises, audio or scripts verbatim, and do not scrape third-party sites (e.g. vnjpclub). Write original questions that target the same grammar point and label them with the lesson number only.
- Lesson homework copied from the textbooks (owner decision, 2026-12-27) is private: it lives only in the `workbooks` table and the `workbook-images` bucket, readable by class members. Never commit lesson files or their pictures; the teacher uploads a `.zip` (`bai-<n>.json`, `images/bai-<n>/`) on `/teacher/imports`. Flashcards of a lesson go in the same way (`flashcards/bai-<n>.json`, `images/kanji-<k>/`) and are stored with the lesson; uploading one keeps the other. A flashcard file also carries the vocabulary exercises (`part`, id `tv`), sorted by word type: nouns, verbs, adjectives, adverbs, kaiwa phrases (owner decision, 2026-12-28). Check it first with `WORKBOOK_ZIP=<zip> npx vitest run src/lib/workbook-files.test.ts`.

## Prebuilt Audio Standard (Japanese)

- Generate prebuilt audio with Microsoft Edge Neural TTS: `ja-JP-NanamiNeural` (default) or `ja-JP-KeitaNeural` (male voice for dialogues).
- Do not use the Web Speech API in client code; prebuilt audio is the only standard.
- Feed TTS the kana reading for isolated words, not the kanji, so the reading is never ambiguous (e.g. 今日 → きょう, 一日 → ついたち or いちにち as the lesson intends).
- Append `。` to standalone words and use slower pacing (`rate="-10%"`) so long vowels (ー, おう, えい) and the small っ pause are fully articulated.
- Normalize with ffmpeg: 24kHz mono, 64kbps MP3, conservative silence trimming (`-65dB` threshold, `0.15s` start/end padding), EBU R128 loudness (`loudnorm=I=-18:TP=-2:LRA=7`). Never trim with `-50dB` / `-55dB` or padding under `0.15s`: it clips soft onsets and devoiced endings (す, つ).
- Verify before commit: run Whisper (`language="ja"`, `medium`, `initial_prompt="日本語の単語。"`), convert the transcript to kana and compare it with the expected reading; check duration with `ffprobe`. If ASR mishears, adjust pacing or punctuation and re-verify.
- Upload final clips to Supabase Storage and keep `audio_url` in the `vocab` table in sync.

## Clean Code & Modern Engineering Principles

- Clean, modular, self-documenting code. Centralize constants (single source of truth).
- No magic numbers: timeouts, quiz timers, score weights, pass thresholds, pagination sizes are exported named constants in `src/constants/`.
- All user-facing strings, `title`, `aria-label` and tooltips come from a central labels module (e.g. `src/constants/labels.vi.ts`), never loose literals in components.
- Multi-attribute JSX: one attribute per line.
- Prefer modern declarative patterns: Server Components (rendered at build time) by default, Client Components for interactivity and for anything that reads Supabase; no manual DOM manipulation.
- Weigh long-term maintainability over quick hacks.

## Modern Tooling & Anti-Reinvention Rules

- Do not hand-roll infrastructure that well-tested libraries provide.
- UI: shadcn/ui components and `lucide-react` icons; no hand-coded SVG icon paths.
- Data fetching and caching: TanStack Query on the client where needed; forms with React Hook Form + Zod.
- Spaced repetition (phase 2): `ts-fsrs`. Email: Resend + React Email. Error tracking: Sentry.
- Tests: Vitest for domain logic (grading, progress, deadlines); Playwright for the live quiz and homework flows.

## Design System (Cute Sticker Aesthetic)

Owner decision (2026-12-26): the signed-in pages (teacher portal, homework, login) use the same look as `/de-thi`: `PaletteRoot` with the `hoa-*` palettes, soft thin frames, a plain header band (`.top-band`, no dots) and the palette picker (a small round button in the bottom left corner). The Sylvanian friends are the class mascots: palette `cottage` shows their house. The default palette is `mono` (black and white; owner decision, 2026-12-28) and everyone picks their own from there. The moving friends (`Friends`, the bunnies on the week planner, the rider on the loading screen) appear only in palette `cottage` (`useShowsFriends`; owner decision, 2026-12-28), and never the live-class control screen. No yellow anywhere: selected = lavender (`--pick`), deadline = blue (`--event-due`). Keep on-screen text minimal: no how-to sentences on teacher or live-class screens. Calendar and progress colors (`--event-*`, `--bar-*`) mean the same in every palette. The thick-outline sticker rules below now apply only to `/prototype`.

The look follows my Canva class slides: cute Japanese sticker style, beige-pink striped backgrounds, rounded hand-drawn frames with thick dark-brown outlines, rounded fonts, and a bunny mascot.

- Theme tokens only: every color is a CSS variable defined per theme in `src/styles/themes.css` and mapped in the Tailwind theme. Never hardcode hex values in components.
- Themes (student-selectable, saved in `profiles.theme`, applied with `data-theme` on `<html>`): `sakura` (default), `matcha`, `lemon`, `sora`.

| Token | sakura | matcha | lemon | sora |
| --- | --- | --- | --- | --- |
| `--bg` | #FFF6F1 | #F3FAF6 | #FFFBEA | #F2F7FD |
| `--stripe` | #FDE3DF | #DDF1E8 | #FFF1B8 | #DCEBFA |
| `--primary` | #F4A0AE | #7CC8B0 | #F7CF3D | #8DB8E8 |
| `--accent` | #93D3C2 | #F4A0AE | #F4A0AE | #FFD84D |
| `--ink` | #3B2418 | #3B2418 | #3B2418 | #3B2418 |
| `--surface` | #FFFFFF | #FFFFFF | #FFFFFF | #FFFFFF |

- Text is always `--ink`, including on `--primary` buttons. Never white text on pastel fills. Check WCAG AA contrast for every new theme.
- Frames: `border: 3px solid var(--ink)`, radius `24px` for cards and `9999px` for pills, hard sticker shadow `0 4px 0 var(--ink)`. No blurred shadows, no gradients.
- Page background: vertical stripes of `--bg` and `--stripe`. Content cards sit on `--surface`.
- Section headers: numbered ribbon label component (e.g. "03 About you").
- Fonts (Google Fonts via `next/font`): `M PLUS Rounded 1c` for body (supports Vietnamese and Japanese), `Baloo 2` for Vietnamese headings, `Mochiy Pop One` for Japanese display headings only (it has no Vietnamese glyphs).
- Mascot reactions as reusable components: correct answer = thumbs-up + sparkle, wrong answer = comforting pose, lesson completed = light confetti. Respect `prefers-reduced-motion`.
- Illustrations sit at card corners or peek from edges; they never cover exercise content or answer options.
- Teacher live-quiz console must be readable on a projector: large type scale, high contrast.

### Illustrations

- Owner decision: this is a private, login-only personal site, and the owner supplies the Usagi illustration assets. Use only the files the owner places in `public/illustrations/`; never download, trace or generate character art yourself.
- List each asset in `public/illustrations/README.md` (file name, pose, where it is used).
- Keep the site private: every page that shows illustrations requires login, `robots.txt` disallows all, and pages send `noindex`. Never add public marketing pages, Open Graph images or a favicon that use these characters.
- Reference illustrations through a single `Mascot` component with named poses (e.g. `wave`, `thumbsUp`, `peek`, `comfort`, `celebrate`), so assets can be swapped in one place later.

## UI Cross-Device Verification

Students mainly use laptops, and the teacher projects the live quiz. For every UI change, check for overflow, clipping, overlap and awkward stretching on:

- MacBook Pro 14": ~`1512 × 982` CSS viewport (primary target).
- 13" Windows laptop: `1366 × 768` (smallest primary target).
- Projector / external screen for the teacher console: `1920 × 1080`; text must be readable from the back of the room.
- iPhone 14 Pro Max: `430 × 932` (secondary: homework must still be usable).

## Project Preference

This is a personal project. I prefer a simple single-branch workflow because I do not want to review pull requests for every small change. Read `INSTRUCTIONS.md` first and follow it strictly. This project uses only one branch: `main`.
