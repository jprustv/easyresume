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

This project uses a small centralized helper at `lib/analytics.ts` to fire client-side events via `gtag` or `window.dataLayer.push()` as a graceful fallback. When adding new tracking, call `analytics.trackEvent(eventName, params)` or `analytics.trackConversion(payload)` from client-side code.

Here is a reference list of the events we currently track, along with their locations and suggested metadata. Use consistent naming and avoid sending any PII.

| Event name | Description | Where to call | Params (examples) |
|---|---|---|---|
| `site_visit` | Site entry / page view | `App.tsx` (on mount) | `{ path }` |
| `start_new_profile` | When the user resets/starts over | `App.tsx` (handleStartOver) | `{}` |
| `resume_uploaded` | When a user uploads a resume (parsing or server upload) | `App.tsx` (`processFile`) or `ResumePreview.tsx` after server upload | `{ fileName, fileSize, fieldsParsed }` or `{ resumeId, htmlUploaded }` |
| `resume_upload_failed` | Upload / parse failure | `App.tsx` (processFile catch) | `{ fileName, error }` |
| `generate_resume_start` / `generate_resume_complete` | AI resume generation start/completion | `App.tsx` (handleGenerate) | `{ language, htmlLength }` |
| `refine_resume_start` / `refine_resume_complete` | Refinement start/completion | `App.tsx` (handleRefine) | `{ language, htmlLength }` |
| `open_preview` | When preview modal is opened | `App.tsx` (setShowPreviewModal) | `{ language }` |
| `download_final_started` / `download_final_completed` | Final PDF download actions | `App.tsx` (handleDownloadFinal) | `{ resumeId }` |
| `checkout_started` | When the user begins a Pro subscription checkout | `components/PricingClient.tsx` (handleCheckout) | `{ planInterval, currency }` |
| `stripe_checkout_redirect` | Redirect to Stripe subscription checkout | `components/PricingClient.tsx` (after session created) | `{ planInterval }` |
| `ai_generate_field_start` / `ai_generate_field_complete` | When user clicks AI wand on fields (headline/about/experience) | `components/ProfileEditor.tsx` | `{ field, success, length, index? }` |
| `review_modal_open` / `review_submitted` | Feedback modal open and submit | `components/FeedbackModal.tsx` | `{ resumeId, rating, comment_length }` |
| `conversion` (Google Ads) | Google Ads conversion tracking (value, transaction id) | `App.tsx` (on `?subscription_success=true`) | `{ send_to, value, currency, transaction_id }` |

Recommendations
- Use the `lib/analytics.ts` helper so all events funnel through a single place (it handles gtag/dataLayer fallback). This keeps instrumentation consistent and easy to update.
- Avoid PII: do not send names or emails in analytics payloads.
- Use IDs (like `resumeId`, `userId`, `sessionId`) if needed, but ensure your analytics policy and data retention settings are in line with privacy requirements.

GA4 Tips
- If using GA4, some event names could be aligned to their recommended names (e.g., `begin_checkout`, `purchase`) to get richer built-in reporting. You can map custom events to both GA4 and GA Ads via `gtag('event', name, ...)`.
- For purchase-like events, include `value`, `currency`, and optionally `items` array with non-PII item ids.

Testing & Validation
- In dev: gtag might not be loaded, so the helper falls back to `dataLayer` & console debug logs in non-production.
- You can spy on `window.dataLayer.push` or temporarily set `dataLayer.push = (x) => console.log('dataLayer.push', x);` to see outgoing events in the dev console.
- In production (Vercel), verify the Google Tag Manager scripts are loaded via the `app/layout.tsx` snippet and check events in the GA DebugView or Network inspector.

If you'd like, we can add a `CONTRIBUTING.md` snippet describing naming conventions and event examples for contributors.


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

