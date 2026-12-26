# Japaneasy (Vibecode LMS)

LMS for JLPT N5/N4 Japanese classes. Rules for all coding agents: see `INSTRUCTIONS.md`.

- **Site**: Next.js static export on GitHub Pages. `.github/workflows/deploy.yml` checks and publishes every push to `main`.
- **Data, sign-in, permissions**: Supabase. Schema in `supabase/migrations/`; Row Level Security decides who can read and write what.
- **Teacher sign-in**: a private link, `/login/#email=<account>&key=<password of the admin account>`, opened once per browser. Never commit it. If it is lost or leaked, set a new random password on the admin account in Supabase and end that account's sessions.
- **Server code**: Supabase Edge Functions in `supabase/functions/`. `homework` serves questions without answers and grades each exercise as it is submitted; `class-access` signs students in when they pick their class and name on the front page and type their private code, and lets the teacher add names, renew codes and remove devices (deploy it with the platform JWT check off: it checks callers itself); `rewards` records daily visits, restreaks and streak milestones; `calendar-sync` copies teaching sessions from the teacher's Google Calendar (needs the project secret `GOOGLE_CALENDAR_ICS_URL`, the calendar's private iCal address); `extract-pdf` reads scanned PDFs with Claude (needs the project secret `ANTHROPIC_API_KEY`).

```bash
npm install
npm run dev              # http://localhost:3000 (needs .env.local, see below)
npm test                 # Vitest tests
npm run build            # static site in out/
npm run build:functions  # one deployable file per Edge Function in supabase/functions/dist/
```

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (both public; the values are in the workflow).
Edge Functions are deployed separately from the site: build them, then deploy each `dist/<name>/index.js` as `index.js`.
