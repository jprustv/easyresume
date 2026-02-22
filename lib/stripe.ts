
import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

if (!STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
}

export const stripe = new Stripe(STRIPE_SECRET_KEY, {
  // Fix: Cast apiVersion to any to resolve type mismatch with specific installed Stripe SDK version
  apiVersion: '2025-02-24.acacia' as any, // Use latest API version
  typescript: true,
});
