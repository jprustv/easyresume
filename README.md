<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# EasyResume

AI-powered resume generator with Stripe subscriptions (Free + Pro tiers), Supabase storage, and a hybrid Vite + Next.js setup.

## Tech Stack

- **Frontend:** React + Tailwind via CDN (Vite for local dev, Next.js App Router in production)
- **Backend / API:** Next.js (app router) deployed on Vercel
- **Database & Storage:** Supabase (Postgres + Storage)
- **Subscriptions:** Stripe Checkout (subscription mode) + Webhooks (Free + Pro tiers)
- **AI:** Google Gemini (via server-side API routes)

---

## 1. Local Development

The recommended local workflow uses **Vite** for fast frontend dev while still hitting the **Next.js API routes** for backend logic.

### 1.1 Prerequisites

- Node.js 18 or newer
- npm
- Accounts / credentials for:
  - Supabase
  - Stripe
  - Google Gemini

### 1.2 Environment Variables

Create a `.env.local` file in the project root with at least:

```bash
# Supabase
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
NEXT_PUBLIC_SUPABASE_URL=$SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Stripe (subscription model)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_PRICE_ID_MONTHLY_USD=price_...      # Monthly Pro plan (USD)
STRIPE_PRICE_ID_YEARLY_USD=price_...       # Yearly Pro plan (USD)
STRIPE_PRICE_ID_MONTHLY_BRL=price_...      # Monthly Pro plan (BRL)
STRIPE_PRICE_ID_YEARLY_BRL=price_...       # Yearly Pro plan (BRL)

# Gemini
GEMINI_API_KEY=your_gemini_api_key
```

> Update variable names/values to match your actual Supabase and Stripe setup.

### 1.3 Install Dependencies

```bash
npm install
```

### 1.4 Run the App Locally

For normal local development, use Vite:

```bash
npm run dev
```

This starts the Vite dev server (usually on `http://localhost:5173`) and loads the React app defined in `App.tsx`.

> Note: Next.js API routes (in `app/api/*`) are used in production. During local dev with Vite, those routes are not served automatically by Vite; if you want to exercise them locally, run Next separately (see below) or test them in your deployed Vercel environment.

### 1.5 Optional: Run Next.js Locally

If you want to run the Next.js app (including pages under `app/` and API routes under `app/api/`) locally using the Next dev server:

```bash
npm run next-dev
```

This will start Next.js on its default port (usually `http://localhost:3000`).

---

## 2. Deploying to Vercel

The production deployment uses **Next.js** only (Vercel does not use the Vite dev setup).

### 2.1 Configure the Project

1. Push this repository to GitHub (or another supported Git provider).
2. In Vercel, create a new project and import this repo.
3. Vercel will auto-detect a Next.js app because of the `app/` directory and `next-env.d.ts`.
4. Ensure your `package.json` has:

```json
"scripts": {
  "dev": "vite",
  "build": "next build",
  "next-dev": "next dev",
  "next-build": "next build",
  "next-start": "next start",
  "lint": "eslint ."
}
```

Vercel will use `npm run build` → `next build`.

### 2.2 Environment Variables on Vercel

In your Vercel project settings, under **Environment Variables**, configure at least:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET` (from Stripe Dashboard → Webhooks → your endpoint)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_PRICE_ID_MONTHLY_USD`
- `STRIPE_PRICE_ID_YEARLY_USD`
- `STRIPE_PRICE_ID_MONTHLY_BRL`
- `STRIPE_PRICE_ID_YEARLY_BRL`
- `GEMINI_API_KEY`

Redeploy after any env var changes.

### 2.3 Production Stripe Webhook

In Stripe Dashboard:

1. Go to **Developers → Webhooks**.
2. Create an endpoint with URL:
   - `https://www.easyresume.app/api/webhook` (or your canonical Vercel domain).
3. Select the following events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`
4. Copy the **Signing secret** (`whsec_...`) and paste it into Vercel as `STRIPE_WEBHOOK_SECRET`.

The webhook handler at `app/api/webhook/route.ts` manages the full subscription lifecycle — creating, updating, and cancelling subscriptions in the `subscriptions` table.

---

## 3. Using Stripe CLI for Local Webhooks

During local development, you can use the **Stripe CLI** to forward Stripe events (like `checkout.session.completed`) to your local Next.js dev server.

### 3.1 Install Stripe CLI

See the official docs: https://stripe.com/docs/stripe-cli

On Windows (PowerShell example):

```powershell
# Example using scoop (if installed)
scoop install stripe
```

Or use the installer from the Stripe docs.

### 3.2 Start Next.js Locally for Webhooks

For Stripe CLI to hit your webhook route, you need the Next server running locally:

```powershell
npm run next-dev
```

This will serve your webhook at:

- `http://localhost:3000/api/webhook`

### 3.3 Forward Webhooks with Stripe CLI

In another terminal, log in and start listening:

```powershell
# Log in (one-time)
stripe login

# Forward subscription events to your local webhook
stripe listen --events checkout.session.completed,customer.subscription.updated,customer.subscription.deleted,invoice.payment_failed --forward-to localhost:3000/api/webhook
```

When you run a test Checkout (in test mode), Stripe will send events to the CLI, which forwards them to your local `POST /api/webhook` route.

The CLI will print a **Webhook signing secret** (another `whsec_...` value). For local development, you can set:

```bash
STRIPE_WEBHOOK_SECRET=whsec_from_stripe_cli
```

in your `.env.local` so the local Next.js handler validates signatures correctly.

### 3.4 Trigger a Test Event

You can also trigger a test event directly via the CLI while listening:

```powershell
stripe trigger checkout.session.completed
```

This should result in a 200 response from `http://localhost:3000/api/webhook` and a new row in your Supabase `subscriptions` table (when connected to the same database).

---

## 4. Linting and Building

To run lint checks:

```bash
npm run lint
```

To run a production build (same as Vercel):

```bash
npm run build
```

If this succeeds locally, your Vercel build should also succeed, assuming env vars are configured correctly.

---

## 5. Project Structure (High-Level)

- `App.tsx` – Main React application UI (used by Vite dev and rendered in Next via `app/page.tsx`).
- `app/` – Next.js App Router entrypoints:
  - `app/layout.tsx` – Global layout, Tailwind CDN setup, and global styles.
  - `app/page.tsx` – Renders the `App` component.
  - `app/pricing/page.tsx` – Pricing page (Free vs Pro comparison + checkout).
  - `app/api/*/route.ts` – API routes (upload, checkout, webhook, download, subscription, prices, Gemini helpers, etc.).
- `components/` – UI components like `ProfileEditor` and `ResumePreview`.
  - `ProfileEditor` – Badge uploads are manual only; uploaded badge images are resized to 256x256 on the client and stored as small Data URL strings (the app does not automatically lookup badges).
- `services/` – Client and server helpers (Gemini, resume parsing, LinkedIn integration).
- `lib/` – Shared clients (Stripe, Supabase admin, etc.).

Use this as a reference when changing behavior or wiring new features.

## Analytics Events (Google Tag Manager / Google Analytics)

This project centralizes client-side tracking in `lib/analytics.ts`. Use `analytics.trackEvent(eventName, params)` for ordinary events and `analytics.trackConversion(payload)` for Google Ads conversions. The helper prefers `gtag` and falls back to `window.dataLayer.push()` so instrumentation is resilient across environments.

Below is a canonical list of events currently emitted in the app, where they are fired, and example parameters. Stick to these names when adding new instrumentation and avoid sending PII (names, emails, raw resume text).

| Event name | Description | Where to call | Params (examples) |
|---|---:|---|---|
| `site_visit` | Page entry / first load | `App.tsx` | `{ path }` |
| `start_new_profile` | User clears data / starts over | `App.tsx` | `{}` |
| `resume_uploaded` | User uploaded a resume for parsing | `App.tsx` (`processFile`) | `{ fileName, fileSize, fieldsParsed }` |
| `resume_upload_failed` | Resume parsing/upload failed | `App.tsx` (`processFile` catch) | `{ fileName, error }` |
| `generate_resume_start` | AI resume generation started | `hooks/useResumeGeneration.ts` | `{ language }` |
| `generate_resume_complete` | AI resume generation completed | `hooks/useResumeGeneration.ts` | `{ language, htmlLength }` |
| `refine_resume_start` | User requested a refinement of generated resume | `hooks/useResumeGeneration.ts` | `{ language }` |
| `refine_resume_complete` | Resume refinement completed | `hooks/useResumeGeneration.ts` | `{ language, htmlLength }` |
| `tailor_resume_start` | Job-tailoring flow started (Pro) | `hooks/useResumeGeneration.ts` | `{ language }` |
| `tailor_resume_complete` | Job-tailoring completed | `hooks/useResumeGeneration.ts` | `{ language, htmlLength }` |
| `ats_score_received` | AI ATS scoring result available | `hooks/useResumeGeneration.ts` / `DashboardClient.tsx` | `{ score, source }` |
| `open_preview` | Preview modal opened | `App.tsx` | `{ language }` |
| `download_final_started` | User started final PDF download (from main flow) | `App.tsx` | `{ resumeId }` |
| `download_final_completed` | Final PDF download completed | `App.tsx` | `{ resumeId }` |
| `download_started` | Download started from inline preview | `components/ResumePreview.tsx` | `{ userId, language }` |
| `download_completed` | Download completed from inline preview | `components/ResumePreview.tsx` | `{ resumeId }` |
| `download_failed` | Download failed (inline preview) | `components/ResumePreview.tsx` | `{ userId, error }` |
| `ai_generate_examples_complete` | AI example bullets generation finished | `lib/exampleBulletsClient.ts` | `{ success, bullets }` |
| `ai_generate_examples_fallback` | AI examples fallback path executed | `lib/exampleBulletsClient.ts` | `{}` |
| `help_me_describe_role_start` | “Help me describe role” AI start | `hooks/useProfileSuggestions.ts` | `{ index }` |
| `help_me_describe_role_complete` | “Help me describe role” AI complete | `hooks/useProfileSuggestions.ts` | `{ index, success, source, bullets }` |
| `help_me_describe_role_try_again` | User retried AI suggestions | `hooks/useProfileSuggestions.ts` | `{ index }` |
| `skill_suggestion_click` | User clicked a suggested skill | `hooks/useProfileSuggestions.ts` | `{ skill }` |
| `profile_editor.step_changed` | Profile editor step changed | `components/ProfileEditor.tsx` | `{ step, name }` |
| `profile_editor.bullet_reordered` | Bullet reorder action | `components/profile-editor/BulletInput.tsx` | `{ from, to }` |
| `profile_editor.bullet_added` | Bullet added by user | `components/profile-editor/BulletInput.tsx` | `{ length }` |
| `profile_editor.bullets_pasted` | Multiple bullets pasted | `components/profile-editor/BulletInput.tsx` | `{ count, mode? }` |
| `profile_editor.bullet_deleted` | Bullet removed | `components/profile-editor/BulletInput.tsx` | `{ index }` |
| `profile_editor.bullet_edited` | Bullet edited | `components/profile-editor/BulletInput.tsx` | `{ index, length }` |
| `profile_editor.suggestion_clicked` | Suggestion inserted into bullets | `components/profile-editor/BulletInput.tsx` | `{ index }` |
| `role_modal_open` | Role modal opened | `components/profile-editor/RoleModal.tsx` | `{}` |
| `role_modal_submit` | Role modal submitted | `components/profile-editor/RoleModal.tsx` | `{ title }` |
| `view_pricing_page` | Pricing page viewed | `components/PricingClient.tsx` | `{ language }` |
| `begin_checkout` | User began Stripe checkout (client event) | `components/PricingClient.tsx` | `{ plan_interval, language, currency, price }` |
| `template_selected` | Template chosen by user | `components/TemplateGallery.tsx` | `{ template_id, template_tier }` |
| `review_modal_open` | Feedback form opened | `components/FeedbackModal.tsx` | `{ resumeId }` |
| `review_submitted` | Feedback submitted | `components/FeedbackModal.tsx` | `{ resumeId, rating, comment_length }` |
| `subscription_cancelled` | User cancelled subscription | `components/SubscriptionClient.tsx` | `{}` |
| `manage_billing_opened` | Billing portal opened | `components/SubscriptionClient.tsx` | `{}` |
| `subscription_success` | Subscription verify success (client) | `components/DashboardClient.tsx` | `{ source, session_id }` |
| `resume_opened` | User opened a saved resume (dashboard) | `components/DashboardClient.tsx` | `{ resume_id }` |
| `resume_deleted` | User deleted a resume | `components/DashboardClient.tsx` | `{ resume_id }` |
| `sign_up` | Email sign-up submitted | `components/AuthModal.tsx` | `{ method: 'email' }` |
| `sign_in` | Email sign-in submitted | `components/AuthModal.tsx` | `{ method: 'email' }` |
| `sign_in_google` | Google OAuth sign-in initiated | `components/AuthModal.tsx` | `{}` |

Additionally, Google Ads conversions are emitted with `analytics.trackConversion(payload)` in these places:

- `App.tsx` — after a successful subscription redirect (`?subscription_success=true`) — payload includes `{ send_to, value, currency, transaction_id }`.
- `components/DashboardClient.tsx` — subscription verify path for users returned to `/dashboard` — same payload shape.

Instrumenting guidelines
- Prefer the shared helper `lib/analytics.ts` so events are consistent and testable.
- Avoid sending PII or long text blobs. Use identifiers (`resumeId`, `sessionId`) when needed for debugging and attribution.
- Use GA4 recommended event names for checkout/purchase flows when possible (e.g., `begin_checkout`, `purchase`) to leverage built-in reports.

Testing & validation
- In development the helper logs to console when `gtag`/`dataLayer` are not available — this is expected.
- To validate in staging/prod: deploy the change, confirm the script in `app/layout.tsx` loads your primary Google Tag (Ads or GTM) and check GA DebugView / Tag Assistant to observe events.
- For Google Ads conversions ensure your Ads ID + label are configured (env vars `NEXT_PUBLIC_GOOGLE_ADS_ID` and `NEXT_PUBLIC_GOOGLE_ADS_LABEL`) and linked to your GA4 property if you want cross-account attribution.

If you'd like, I can also add a short `CONTRIBUTING.md` snippet with naming conventions and a minimal event checklist for reviewers.


## 6. Testing

Unit and integration tests are provided using Jest + ts-jest.

Install dev dependencies:
```bash
npm install
```

Run the tests:
```bash
npm test
```

Notes:
- Tests are located under `__tests__`.
- Tests exclude the `__tests__` directory from TypeScript compilation; Jest uses ts-jest to compile tests.

Run only the unit or integration suites:
```bash
npm run test:unit
npm run test:integration
```

Run only tests that match a partial name (supports passing a partial file name or pattern):
```bash
# Example: runs only the integration test that contains 'generate-res' in the
# file name (works with partial names like 'generate-res')
npm run test:integration -- generate-res
```

Notes:
- If you pass a partial pattern and no test files under the selected scope match, the runner prints a message and exits without running jest. This prevents accidentally running the wider test suite when your pattern matches nothing in the selected scope.

E2E / AI-based validation tests
------------------------------
Some integration tests are E2E and perform real AI API calls (we call the Gemini API). These tests are designed to be run manually or in CI when you have a valid API key. The E2E test will error if a valid `GEMINI_API_KEY` is not present or is set to the placeholder test token; the error will include helpful instructions on how to set the API key (env var or `.env.test`).

To run the E2E tests locally:
```bash
# set your Gemini API key in the environment (PowerShell):
$env:GEMINI_API_KEY = '<your-real-key>'
npm run test:e2e
```

The e2e test validates generated HTML with a real AI auditor that returns a JSON { pass, errors } payload; tests assert the auditor returns a pass.

You can also create a `.env.test` file at the project root with the following content (use `.env.test.example` as a template):
```
GEMINI_API_KEY=your_real_gemini_api_key_here
```

Note: the test runner loads `.env.test` and will override any existing environment variable values so long as the file is present. If you previously set a placeholder token as a global environment variable, delete or update it and restart your terminal to avoid it taking precedence.

Produce local HTML output:
--------------------------
If you want the test to write the generated resume HTML to a local file for inspection, set the `PRODUCE_LOCAL_HTML_FILE` env variable to `true` before running the test. The test will write HTML files into `__tests__/integration/outputs` with Tailwind and Inter font loaded so you can open them in a browser and confirm visually.

PowerShell example:
```powershell
$env:PRODUCE_LOCAL_HTML_FILE = 'true'
$env:GEMINI_API_KEY = '<your-real-key>'
npm run test:e2e
```

Notes:
- The `run-jest.cjs` script prints the fully constructed jest command and lists the test files it found that match your provided partial pattern (handy for debugging when no tests run).
- The runner executes the local `node_modules/jest` binary directly for maximum compatibility on Windows and Unix platforms.

