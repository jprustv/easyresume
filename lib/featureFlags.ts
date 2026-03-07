/**
 * Lightweight, env-driven feature flags.
 *
 * Client-visible flags MUST use the `NEXT_PUBLIC_` prefix so Next.js
 * inlines them at build time. Each flag defaults to `false` (off).
 *
 * Usage:
 *   import { FEATURE_QUICK_ACTIONS } from '../lib/featureFlags';
 *   if (FEATURE_QUICK_ACTIONS) { … }
 */

function envBool(key: string): boolean {
  const val = process.env[key];
  return val === 'true' || val === '1';
}

/** ATS-driven quick-action chips in the preview sidebar. */
export const FEATURE_QUICK_ACTIONS = envBool('NEXT_PUBLIC_ENABLE_QUICK_ACTIONS');

/** Job tailoring: paste a job description to tailor resume (Pro-only). */
export const FEATURE_JOB_TAILORING = envBool('NEXT_PUBLIC_ENABLE_JOB_TAILORING');
