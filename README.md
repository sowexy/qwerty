# E-STUDYING

An AI-supported learning and exam-preparation app for Grade 3–7 and Form 1–4 students, built with Next.js, Supabase, and Gemini.

## Features

- Student sign-up, login, profiles, and an authenticated dashboard.
- Paste a syllabus as text, analyse it in sections, review and edit extracted topics, then save it to Supabase.
- Generate a study timetable from saved topics, exam date, study hours, and preferred study times. Mark sessions complete and schedule Friday assessments.
- Ask the AI tutor for structured lessons, worked examples, and interactive practice questions with answer feedback.
- Render Markdown and LaTeX mathematics with KaTeX.
- Save assessment results and restore unfinished assessment drafts.
- Row Level Security policies scope student data to the authenticated Supabase user.

## Requirements

- Node.js 20 or newer
- A Supabase project with email/password authentication enabled
- A Gemini API key for the server-side AI features

## Run locally

1. Install dependencies with `npm ci` (or `pnpm install`).
2. Copy `.env.example` to `.env.local` and set the three environment values. Never commit `.env.local`.
3. Run `supabase/schema.sql` for a new database. For an existing database, apply `supabase/migrations/20261211_learning_upgrade.sql`.
4. Run `npm run dev` and open `http://localhost:3000`.

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY` (server-side only; do not use a `NEXT_PUBLIC_` prefix)

No Supabase service-role key is needed by this application.

## Production build

Run `npm run build`. Before launch, configure the same environment variables in the hosting provider and apply the database migration.

## API routes

- `POST /api/syllabus/analyse` — authenticated JSON syllabus text, subject, level, and curriculum.
- `POST /api/timetable/generate` — authenticated JSON topics and scheduling preferences.
- `POST /api/tutor` — authenticated lesson request and syllabus context.
- `POST /api/tests/generate` — authenticated practice assessment generation.
- `POST /api/tests/grade` — authenticated answer marking and feedback.

## Limitations

- AI syllabus extraction and marking require review; generated material can contain errors or miss ambiguous source content.
- Live Gemini and Supabase flows need valid project credentials and were not end-to-end tested as part of the local production build.
- Apply database migrations before using the new assessment draft and practical-activity fields.
- Add rate limits, usage budgets, privacy/parental-consent workflows, monitoring, and a security review before a public launch for children.

