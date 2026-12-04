-- EasyResume: database schema.
--
-- The production tables were created in the Supabase dashboard and never
-- committed, so this baseline was rebuilt from the columns the application
-- reads and writes. It includes the changes from the earlier ad-hoc migrations
-- (cover_letters.sql, share_for_review.sql, add-pix-payment-method.sql).
--
-- The app talks to these tables from the server with the service-role key,
-- which bypasses RLS. The browser uses the anon key for auth only. RLS is
-- enabled everywhere as a safety net, with owner-only policies.

-- ─────────────────────────────────────────────────────────────────────────────
-- resumes: one row per resume a user works on
-- ─────────────────────────────────────────────────────────────────────────────
create table public.resumes (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  name              text default 'Untitled Resume',
  status            text,                -- e.g. 'generated' once a PDF exists
  html_content      text,                -- generated resume HTML
  profile_data      jsonb,               -- the ProfileData the user entered
  ats_score         jsonb,               -- last ATS score result
  template_id       text,
  storage_path      text,                -- PDF path in the "resumes" bucket
  -- Share for review
  share_token       uuid unique,
  share_enabled     boolean not null default false,
  share_created_at  timestamptz,
  share_expires_at  timestamptz,
  share_author_name text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index idx_resumes_user_updated on public.resumes (user_id, updated_at desc);
create index idx_resumes_share_token on public.resumes (share_token) where share_token is not null;

alter table public.resumes enable row level security;

create policy "Users can manage own resumes"
  on public.resumes for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Public can view shared resumes"
  on public.resumes for select
  using (share_enabled = true and share_expires_at > now());

-- ─────────────────────────────────────────────────────────────────────────────
-- cover_letters: one AI-generated cover letter per resume
-- ─────────────────────────────────────────────────────────────────────────────
create table public.cover_letters (
  id           uuid primary key default gen_random_uuid(),
  resume_id    uuid not null unique references public.resumes (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  html_content text,
  content      jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.cover_letters enable row level security;

create policy "Users can manage own cover letters"
  on public.cover_letters for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- subscriptions: one row per user (Stripe or Mercado Pago PIX)
-- Not used in local mode (LOCAL_MODE=true treats everyone as Pro).
-- ─────────────────────────────────────────────────────────────────────────────
create table public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null unique references auth.users (id) on delete cascade,
  payment_method         text not null default 'stripe',   -- 'stripe' | 'pix'
  stripe_customer_id     text,
  stripe_subscription_id text,
  mp_payment_id          text,                             -- Mercado Pago payment id (PIX)
  status                 text not null,                    -- Stripe status, e.g. 'active'
  plan_interval          text,                             -- 'monthly' | 'yearly'
  price_currency         text,                             -- 'usd' | 'brl'
  current_period_start   timestamptz,
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  reminder_sent          boolean not null default false,   -- PIX expiry reminder sent
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index idx_subscriptions_stripe_subscription_id on public.subscriptions (stripe_subscription_id);

alter table public.subscriptions enable row level security;

create policy "Users can view own subscription"
  on public.subscriptions for select
  using (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- reviews: feedback users leave after generating a resume
-- ─────────────────────────────────────────────────────────────────────────────
create table public.reviews (
  id         uuid primary key default gen_random_uuid(),
  resume_id  uuid references public.resumes (id) on delete set null,
  user_id    uuid references auth.users (id) on delete set null,
  rating     integer not null check (rating between 1 and 5),
  comment    text,
  source     text,
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;
-- No policies: only the server (service role) reads and writes reviews.

-- ─────────────────────────────────────────────────────────────────────────────
-- admin_users: who can open /admin
-- To make yourself an admin locally:
--   insert into public.admin_users (user_id)
--   select id from auth.users where email = 'you@example.com';
-- ─────────────────────────────────────────────────────────────────────────────
create table public.admin_users (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
-- No policies: only the server (service role) reads admin_users.

-- ─────────────────────────────────────────────────────────────────────────────
-- Storage: private bucket for generated PDFs and their preview HTML
-- (paths look like <user_id>/resumes/<resume_id>.pdf)
-- ─────────────────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;
