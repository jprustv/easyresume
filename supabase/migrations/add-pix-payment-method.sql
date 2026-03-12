-- PIX Payment Method: extend subscriptions table for Mercado Pago PIX payments
-- Adds payment_method to distinguish Stripe vs PIX, makes Stripe-specific columns nullable,
-- adds Mercado Pago payment ID, and a flag for expiry reminder emails.

-- Track which payment provider was used
ALTER TABLE subscriptions ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'stripe';

-- PIX records won't have Stripe IDs — make these nullable
ALTER TABLE subscriptions ALTER COLUMN stripe_customer_id DROP NOT NULL;
ALTER TABLE subscriptions ALTER COLUMN stripe_subscription_id DROP NOT NULL;

-- Mercado Pago payment reference
ALTER TABLE subscriptions ADD COLUMN mp_payment_id TEXT;

-- Track whether the 3-day expiry reminder has been sent (PIX-only)
ALTER TABLE subscriptions ADD COLUMN reminder_sent BOOLEAN NOT NULL DEFAULT FALSE;
