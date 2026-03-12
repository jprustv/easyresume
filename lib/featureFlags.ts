/**
 * Lightweight, env-driven feature flags.
 *
 * Client-visible flags MUST use the `NEXT_PUBLIC_` prefix so Next.js
 * inlines them at build time.  Each flag defaults to `false` (off).
 *
 * IMPORTANT: Next.js only replaces `process.env.NEXT_PUBLIC_*` when
 * accessed as a **static string literal**.  Dynamic access like
 * `process.env[variable]` is NOT inlined and will be `undefined` on
 * the client.  Always use the full literal expression below.
 *
 * Usage:
 *   import { FEATURE_QUICK_ACTIONS } from '../lib/featureFlags';
 *   if (FEATURE_QUICK_ACTIONS) { … }
 */

function toBool(val: string | undefined): boolean {
  return val === 'true' || val === '1';
}

/** ATS-driven quick-action chips in the preview sidebar. */
export const FEATURE_QUICK_ACTIONS = toBool(process.env.NEXT_PUBLIC_ENABLE_QUICK_ACTIONS);

/** Job tailoring: paste a job description to tailor resume (Pro-only). */
export const FEATURE_JOB_TAILORING = toBool(process.env.NEXT_PUBLIC_ENABLE_JOB_TAILORING);

/** PIX payment method for Brazilian users (Mercado Pago). */
export const FEATURE_PIX_PAYMENTS = toBool(process.env.NEXT_PUBLIC_ENABLE_PIX_PAYMENTS);
