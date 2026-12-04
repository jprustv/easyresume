# EasyResume

An AI-powered resume builder. You upload an existing resume or fill in your profile step by step. Google Gemini writes the bullets and the summary and checks the result against an ATS (applicant tracking system) score, and you export a polished PDF in one of 22 templates. It can also write a matching cover letter and tailor a resume to a job description.

> **Project status:** EasyResume ran as a paid SaaS (Stripe and Mercado Pago PIX subscriptions) and was shut down in December 2026. The code is published as-is under the MIT license. It is no longer maintained as a product, but it still runs on your own machine. See [Run it locally](#run-it-locally).

## Features

- Resume upload and parsing (PDF): profile fields are pre-filled by Gemini
- Step-by-step profile editor with AI help: "describe this role" bullets, skill suggestions, a readiness meter
- 22 resume templates with matching cover-letter templates
- ATS score with quick-action fixes
- Job tailoring: paste a job description to tailor the resume
- Cover letter generation
- Shareable review links (`/r/<token>`)
- English and Portuguese (pt-BR) UI
- Admin dashboard (users, reviews, analytics)

## Tech stack

- **App:** Next.js 16 (App Router), React 19, TypeScript, Tailwind (CDN)
- **AI:** Google Gemini (`@google/genai`), called from API routes only
- **Auth, database and storage:** Supabase (Postgres, Auth, Storage)
- **PDF rendering:** headless Chromium: Playwright locally, or the AWS Lambda in [`lambda/resume-pdf-generator`](lambda/resume-pdf-generator) when hosted
- **Payments (hosted only):** Stripe subscriptions, Mercado Pago PIX
- **Monitoring (optional):** Sentry

## Run it locally

Local mode needs only a Gemini API key. Supabase runs in Docker, PDFs are rendered by a local Chromium, and every signed-in user gets Pro features. Stripe, AWS and Vercel aren't involved.

### Prerequisites

- Node.js 20+
- Docker (for local Supabase)
- A Gemini API key from https://aistudio.google.com/apikey

### Steps

```bash
# 1. Install dependencies, and the Chromium used for PDF rendering
npm install
npx playwright install chromium

# 2. Start local Supabase. The first run downloads the Docker images.
#    This applies supabase/migrations and creates the private "resumes" storage bucket.
npm run db:start

# 3. Configure the app
cp .env.example .env.local
#    Fill in GEMINI_API_KEY, then copy the keys printed by `npx supabase status`:
#      Project URL  -> NEXT_PUBLIC_SUPABASE_URL
#      Publishable  -> NEXT_PUBLIC_SUPABASE_ANON_KEY
#      Secret       -> SUPABASE_SERVICE_ROLE_KEY

# 4. Run the app
npm run dev
```

Open http://localhost:3001 and **sign up with email and password**. Local Supabase doesn't require email confirmation. Google sign-in isn't configured locally.

Supabase Studio, where you can browse your data, is at http://127.0.0.1:54323. Stop the database with `npm run db:stop`. Your data persists in a Docker volume between restarts. `npm run db:reset` wipes it and re-applies the migrations.

### What `LOCAL_MODE=true` changes

- Every signed-in user is treated as **Pro**: all templates, job tailoring and cover letters, without a subscription.
- PDFs are rendered by `POST /api/pdf` using Playwright's Chromium. The route returns 404 unless `LOCAL_MODE=true`, because an HTML-to-PDF endpoint on a public server could be abused to fetch arbitrary URLs. **Never enable local mode on a public deployment.**
- The pricing page and billing actions don't work, since there is no Stripe configuration.

To make yourself an admin (to open `/admin`), run this in Studio's SQL editor:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'you@example.com';
```

## Configuration

All configuration comes from environment variables. [`.env.example`](.env.example) lists every variable, split into the ones local mode needs and the ones only a hosted deployment uses (Stripe, Mercado Pago, Resend, Sentry, Google Ads/GA4, the PDF Lambda endpoint).

Feature flags (`NEXT_PUBLIC_ENABLE_*`) are read in [`lib/featureFlags.ts`](lib/featureFlags.ts).

## Project structure

```
app/                 Next.js routes: pages and API routes (app/api/*)
components/          UI: profile editor, preview, dashboard, admin
contexts/            Auth, language and notification providers
hooks/               Resume / cover letter generation and suggestion hooks
lib/                 Supabase, Stripe, tier and local-mode helpers, analytics
services/            Gemini prompts and resume parsing
templates/           Resume and cover-letter templates (React, rendered to HTML)
locales/             en / pt strings
supabase/            Local Supabase config and the database schema migration
lambda/              AWS Lambda for PDF rendering (hosted deployments)
__tests__/, e2e/     Jest unit/integration tests and Playwright e2e tests
```

## Tests

```bash
npm test                    # all Jest tests
npm run test:unit
npm run test:integration
npm run test:integration -- generate-res   # filter by partial file name
```

Most tests mock Gemini, Supabase and Stripe. The e2e test (`npm run test:e2e`) makes real Gemini calls and needs `GEMINI_API_KEY`, either set in your environment or in a `.env.test` file at the project root. It also calls a PDF endpoint, `NEXT_PUBLIC_RESUME_PDF_ENDPOINT`. Set `PRODUCE_LOCAL_HTML_FILE=true` to write the generated HTML under `__tests__/` for inspection.

## Hosted deployment (historical)

Production ran on Vercel with hosted Supabase, Stripe, the PDF Lambda and Sentry. To run your own hosted copy:

1. Create a Supabase project and apply `supabase/migrations` (for example with `npx supabase link` and `npx supabase db push`).
2. Deploy the PDF Lambda. See [`lambda/resume-pdf-generator/README.md`](lambda/resume-pdf-generator/README.md). Set `NEXT_PUBLIC_RESUME_PDF_ENDPOINT` to its URL.
3. Configure Stripe: four recurring prices (monthly/yearly in USD and BRL), plus a webhook to `/api/webhook` for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed`.
4. Set the hosted variables from `.env.example` in Vercel, leaving `LOCAL_MODE` unset, and deploy. The build command is `npm run build`.

For local webhook testing, run `stripe listen --forward-to localhost:3001/api/webhook` with the Stripe CLI.

## Analytics

Client-side events go through [`lib/analytics.ts`](lib/analytics.ts) (`analytics.trackEvent`, `analytics.trackConversion`), which sends to GA4 or Google Ads when they're configured and logs to the console otherwise. Events never include personal data such as names, emails or resume text.

## License

[MIT](LICENSE)
