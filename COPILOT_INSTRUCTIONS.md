Copilot Instructions — ResumeGen
=================================

Purpose
-------
This file contains short, actionable instructions for an assistant (Copilot) that will be modifying the ResumeGen codebase. The main goal is to be safe, consistent, and to avoid regressions when changing user-facing behavior.

Key Points — Always follow these...
----------------------------------
- Run the local build & lint before changing behavior: `npx tsc --noEmit; npm run lint; npm run next-build`.
- Never hardcode secrets. Use environment variables and confirm that changes don't leak values into client bundles.
- If you add or change any user-facing string (button text, labels, errors, toast messages, emails):
  - Always update `locales/en.ts` and `locales/pt.ts` with the new key and translations.
  - Use `t('path.to.key')` from `useLanguage()` (LanguageContext) instead of JSX literal text.
  - Add the same key to both files and check both languages render properly in dev.
- If you modify server routes (app/api/*):
  - Validate local Next build + run server (`npm run next-dev`) and test webhook or download endpoints with curl or Stripe CLI.
  - Add console logs to verify the incoming shape if you’re investigating an issue, but avoid printing secrets or tokens.
- When adding or editing public APIs that return PDFs, JSON or binary responses:
  - Prefer `Content-Type` to be correct (e.g., `application/pdf`) and add appropriate fallbacks if any (e.g., JSON->pdfBase64) in client code.
  - Use the shared download helper `lib/download.ts` to provide consistent UX (spinner, progress, error handling).
- For preview/protected environments (Vercel Preview): ensure the webhook endpoint is allowed by deployment protection or use a Vercel protection bypass token when testing with Stripe.

Project Overview (quick glance)
--------------------------------
- Frontend: React / Tailwind / Vite (for local dev) — `App.tsx` is the main client entry used by the `app/page.tsx` server entry.
- Backend/API: Next.js App Router (app/), API routes in `app/api/*`.
- Localized strings: `locales/en.ts`, `locales/pt.ts`.
- Storage & DB: Supabase (admin client in `lib/supabase.ts`, uses `SUPABASE_SERVICE_ROLE_KEY`).
- Subscriptions: Stripe subscription model (Free + Pro tiers). Checkout in `app/api/checkout/route.ts`, webhook lifecycle in `app/api/webhook/route.ts`, status/cancel/portal in `app/api/subscription/*`.
- Pricing: `app/pricing/page.tsx` + `components/PricingClient.tsx` — displays Free vs Pro comparison with interval toggle and checkout flow.
- Template gating: Pro templates (creative, minimal, executive, elegant, bold) are locked for free-tier users. Free templates (modern, classic, professional) available to all.
- Auth context: `contexts/AuthContext.tsx` exposes `tier` ('free' | 'pro'), `subscriptionStatus`, `subscriptionEnd`, `cancelAtPeriodEnd`, and `refreshSubscription()`.
- PDF generation: `lib/download.ts` handles client-side fetch→blob downloads; server-side PDF generation handled by a Lambda or Next endpoint.

Important Checks before PR creation
-----------------------------------
1. Does the change affect a user-facing string? If yes:
   - Add keys to `locales/en.ts` and `locales/pt.ts`.
   - Use the `t('...')` function when rendering text.
2. If you change server logic that affects subscriptions or downloads:
   - Confirm webhook correctly upserts into `supabaseAdmin.from('subscriptions')` for lifecycle events.
   - Verify checkout creates a subscription session (not payment session).
   - Template tier gating: pro templates require `tier === 'pro'` (active subscription with valid `current_period_end`).
3. If you change authentication/proxy/middleware (preview security):
   - Ensure webhooks and automated server calls are exempted from Basic Auth / Vercel SSO protection (or use Vercel bypass token for testing).
4. If adding a new API route or changing response type: add tests and confirm it returns correct Content-Type headers.

Testing guidance
---------------
- Local testing:
  - Run vite dev for UI: `npm run dev`.
  - Run Next dev (API routes): `npm run next-dev` (port 3001 default in this repo setup).
  - Use `stripe listen --forward-to` to test checkout sessions and webhooks locally. Forward all subscription events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`.
- Integration tests: add small test scripts or Postman collections for webhooks and download routes.

Docs & Comments
---------------
- Use minimal, clear comments explaining why a code pattern exists (especially with workarounds like dev-only delays, Vercel middleware exceptions, or signed webhook behavior).
- If you add new environment variables for a feature, update `.env.example` and `README.md` with brief instructions.

When in doubt
------------
- If adding user-visible changes, ask the product owner or developer for the copy and translations.
- If making changes that affect subscriptions or downloading, confirm with logs and small manual tests (Stripe test mode and Supabase storage checks).
- If changing template tier assignments (free vs pro), update both `templates/index.ts` and the corresponding tests.

Done — keep this file updated when new significant conventions or tools are introduced in the repo.

Sentry guidance
-------
Always add an `await Sentry.flush(2000)` after a `Sentry.captureException` or `Sentry.captureMessage` to make sure the event is logged to Sentry, because there is a situation where if the request ends too fast it might not give enough time for Sentry to flush it.