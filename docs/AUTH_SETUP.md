# Folio authentication — setup

The app code for authentication is complete: Supabase Auth (email/password + Google OAuth,
PKCE), persisted sessions, route protection, and a `profiles` table created automatically
for every new account. What remains is connecting a Supabase project. Until that is done the
Credentials Page says so openly and no account can be created — nothing is simulated.

## 1. Connect the project (required)

1. Create a project at https://supabase.com (free tier is fine).
2. Copy `.env.example` to `.env.local` and set:
   - `VITE_SUPABASE_URL` — Project Settings → API → Project URL
   - `VITE_SUPABASE_ANON_KEY` — Project Settings → API → `anon` / publishable key
3. Run `supabase/setup.sql` (SQL Editor → paste the whole file → Run). It creates the
   `profiles` and `folios` tables, their security policies and the `folio-media` picture
   bucket. With the Supabase CLI, `supabase db push` applies the same two files from
   `supabase/migrations`.
4. Authentication → URL Configuration:
   - Site URL: your production origin (e.g. `https://folio.example`)
   - Redirect URLs: add `http://localhost:5173/dashboard` and `https://<your-domain>/dashboard`
5. Restart `npm run dev`.

Email confirmation is on by default in Supabase. With it on, sign-up shows a
“Check your inbox” step and the link returns the student to `/dashboard`. Turning it off
(Authentication → Providers → Email) signs students in immediately.

## 2. Google sign-in (optional, needs Google Cloud access)

1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID (Web application).
2. Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
3. Supabase → Authentication → Providers → Google: enable, paste Client ID and Client Secret.

Until this is done, “Continue with Google” reports that Google sign-in isn’t enabled yet.

## 3. Hosting

The app uses client-side routes (`/credentials`, `/dashboard`). The host must serve
`index.html` for unknown paths (SPA fallback). Vite’s dev server already does this.

## Data model

`public.profiles` (1:1 with `auth.users`, RLS: owner can read/update) is the anchor for all
Folio data. `public.folios` holds one Folio document per user (about, the seven category
lists, optional sections, site settings and the unsaved draft), with the five-entry limit
enforced by a check constraint. Pictures go in the private `folio-media` storage bucket,
one folder per user.

When a student is signed in, the app reads their row on entering the Dashboard and writes
every change back shortly after they stop (`src/folio/cloud.ts`, used by
`src/dashboard/store.tsx`). Pictures are uploaded to the bucket and stored in the row as
`storage:<path>`; the page shows them through signed links made on each load. Without
Supabase keys the app falls back to the prototype, which keeps its state in the browser session.
