# E-STUDYING authentication fix and deployment checklist

## What changed
- Uses Supabase password sign-in with the original password string unchanged.
- Stores student signup details in Supabase Auth user metadata first.
- Creates the student profile when a session is available; if email confirmation is enabled, profile creation is deferred until the student's first confirmed sign-in.
- Existing profiles are checked before creation and are not overwritten during login.
- Adds session-cookie refresh middleware for the Next.js App Router.
- Uses local-scope sign-out so only the current browser session is signed out.
- Adds password-reset request, PKCE callback and password-update pages.
- Adds clearer messages for common authentication and email-rate-limit errors.

## Required Vercel environment variables
Set these under Vercel → Project → Settings → Environment Variables, for Production (and Preview if used), then redeploy:

- `NEXT_PUBLIC_SUPABASE_URL` — the URL from the same Supabase project used by the website.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — that project's publishable/anon key. Never use a service-role key here.
- `GEMINI_API_KEY` — required by the AI tutor and syllabus features; server-side only.

The two Supabase variables must come from the same project. Do not paste keys into source code or commit `.env.local`.

## Required Supabase dashboard settings
1. Authentication → Providers → Email: enable email/password sign-in.
2. Decide whether email confirmation is required. With confirmation enabled, a student must click the confirmation link before signing in. This code now waits to create the student profile until the first confirmed login.
3. Authentication → URL Configuration:
   - Set Site URL to the deployed website origin, e.g. `https://your-domain.example`.
   - Add `https://your-domain.example/auth/callback` to the allowed Redirect URLs.
   - For local development, also allow `http://localhost:3000/auth/callback`.
4. The supplied screenshots showed an email sending limit of 2 emails/hour. This is a Supabase Auth email-delivery limit, not a password or database setting. For reliable student registration and password recovery, configure a custom SMTP provider under Authentication → SMTP Settings and verify its sender/domain. Do not repeatedly submit signup while rate-limited.

## Database requirements
The existing `public.profiles` table must contain the columns used by signup:
`id`, `full_name`, `country`, `school_name`, `level`, `examination_year`, `examination_date`, `subjects`, `study_hours_per_day`, and `preferred_study_times`.

Keep the existing RLS policies that allow a signed-in user to select/insert/update only their own profile. No users or learning records need to be deleted, and no service-role key is needed by browser code.

## Manual acceptance tests after installing dependencies and configuring Supabase
- Register a new test account. If confirmation is enabled, confirm the email before signing in.
- Sign in with the same email/password.
- Refresh the dashboard; the session should remain active.
- Sign out; only the current session should end.
- Sign in again with the same credentials.
- Request a password reset, open the email link, set a new password, and sign in with it.
- Confirm that the same auth user ID still owns the existing profile, syllabuses, topics, study sessions and tests.

A successful local build does not prove that remote Supabase SMTP, redirect URLs or database RLS are configured correctly; run the above tests against the deployed Supabase project.
