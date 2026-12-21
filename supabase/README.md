# Supabase setup (free)

Office tools still use **browser session storage** for assessments and fees. Supabase is used when you enable **public site analytics** (visits and watch time on the marketing site). `/office` is not tracked.

## 1. Create project

1. Go to [supabase.com](https://supabase.com) → sign up (free).
2. **New project** → pick a name and database password (save it somewhere safe).
3. Wait until the project is ready.

## 2. Run database SQL

1. In Supabase: **SQL Editor** → **New query**.
2. Copy all of `schema.sql` from this folder → **Run**.
3. For website analytics, run **`analytics.sql`**, then **`analytics_rollups.sql`** in the SQL Editor.

## 3. Create a staff login

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Email: e.g. `office@your-school.org` (any email you control).
3. Email must match `VITE_SUPABASE_OFFICE_EMAIL` exactly (e.g. `galaxyenglishschool55@gmail.com`).
4. Password: **exactly the same** as the office gate password (e.g. `Galaxy@1970`).
5. Turn **Auto Confirm User** **ON**, then create the user.

## 4. API keys for the website

1. **Project Settings** → **API**.
2. Copy **Project URL** and **publishable** or **anon public** key (not the **secret** / `service_role` key).
3. If login fails, try the long `eyJ...` **anon** key instead of `sb_publishable_...` in `VITE_SUPABASE_ANON_KEY`.

## 5. Local env file

In the project root, create `.env.local` (never commit this file):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_SUPABASE_OFFICE_EMAIL=galaxyenglishschool55@gmail.com
```

Restart `npm run dev` after changing env.

## 6. Production (GitHub Pages)

`.env.local` works only on your PC. The live site is built on GitHub — add **repository secrets**:

1. GitHub → your repo → **Settings** → **Secrets and variables** → **Actions**
2. **New repository secret** (create all three):

| Name | Value |
|------|--------|
| `VITE_SUPABASE_URL` | `https://xhwgcgfafuxlznreqbfz.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | your `sb_publishable_...` key (not the secret key) |
| `VITE_SUPABASE_OFFICE_EMAIL` | `galaxyenglishschool55@gmail.com` |

3. **Actions** → **Deploy to GitHub Pages** → **Run workflow** (or push to `main`).

After deploy, office save works on the live URL too.

## 7. Local dev — “Cloud save off”?

1. File `.env.local` in project root (next to `package.json`) with the three `VITE_...` lines.
2. Stop and restart: `npm run dev` (env is read only at startup).
3. Use `http://localhost:5173/...` — not the GitHub Pages URL — until secrets are set and redeployed.

## Viewing saved tests

**Table Editor** → `admissions` — filter/sort by date, phone, class.

## Website analytics (visits & watch time)

1. Run `analytics.sql` (creates `site_analytics_events`), then `analytics_rollups.sql` (daily / monthly / yearly views).
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` and GitHub Actions secrets (see below).
3. Redeploy. The React app sends:
   - **`page_view`** on each public route change
   - **`engagement`** with seconds spent (tab hidden, leave page, or ~30s heartbeat)

**View stats:** Office → **Analytics** tab (sign in with Supabase staff user) — switch **Daily / Monthly / Yearly**. Or in Supabase **SQL Editor**: `select * from analytics_daily order by period_start desc limit 30;` (same for `analytics_monthly`, `analytics_yearly`). Only **authenticated** staff can read rollups; anonymous visitors can only insert events.

**Privacy:** Each browser gets a random `visitor_id` in `localStorage` (not name/phone). You can add a short note on the Contact/Privacy page that you use analytics to improve the site.

**Spam:** Open insert is limited by RLS checks. If you see junk rows, tighten policies or move inserts to a Supabase Edge Function later.

## Voice input (Office → Assessment & Fees, Bus Fees)

The mic buttons work out of the box with the **browser's** speech recognition (Chrome / Edge, needs a network that allows the browser's speech service). For better accuracy on Indian accents, names and the school name — and for browsers or networks where the built-in voice fails — turn on **cloud voice**. The browser records the microphone and sends the audio to the `transcribe` Edge Function, which calls OpenAI's speech-to-text with a vocabulary hint (Galaxy English School, Indian names, Sambhajinagar areas). The app uses Indian English only.

You need an OpenAI API key (platform.openai.com → API keys). Cost is a few paise per recording. **Set a monthly spend limit** on the OpenAI account.

1. Install the Supabase CLI and log in: `npm i -g supabase` then `supabase login` (or use `npx supabase ...`).
2. Link the project (project ref is the part of the URL before `.supabase.co`): `supabase link --project-ref YOUR_PROJECT_REF`
3. Store the secrets (never put the OpenAI key in `.env` / GitHub secrets for the website):

   ```bash
   supabase secrets set OPENAI_API_KEY=sk-... ALLOWED_ORIGINS=https://YOUR-GITHUB-PAGES-URL,http://localhost:5173
   ```

   `ALLOWED_ORIGINS` lists the sites allowed to use voice (no trailing slash, scheme + host only, e.g. `https://galaxyenglishschool.github.io`).
4. Deploy: `supabase functions deploy transcribe --no-verify-jwt`
5. Turn it on in the website: add `VITE_CLOUD_SPEECH=true` to `.env.local` (and restart `npm run dev`) and for the live site add a GitHub **Actions variable** (Settings → Secrets and variables → Actions → **Variables** tab) named `VITE_CLOUD_SPEECH` with value `true`, then re-run the deploy workflow. It is a variable, not a secret, because the value is not sensitive.

If the function is missing or fails, the app tells the user and falls back to the browser voice.

Optional: `supabase secrets set SPEECH_MODEL=whisper-1` to use a different model (default `gpt-4o-transcribe`).

## Teachers table

`teachers` is ready in the database; the app UI for teachers can be added later.

## Cost

Free tier is enough for one school’s admission records and teacher list.
