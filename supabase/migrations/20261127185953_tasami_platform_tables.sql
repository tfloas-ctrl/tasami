/*
# TASAMI platform tables

1. New Tables
- `plans`: editable membership tiers (bilingual names, price may stay empty until configured, duration, features, active/featured, order).
- `subscription_requests`: a member's request to join a plan; reviewed by the owner.
- `deposit_requests`: deposit requests with unique reference, optional proof file path, review status and reviewer.
- `withdrawal_requests`: withdrawal requests with destination, fee, multi-step status and reviewer.
- `notifications`: in-app bilingual notifications per member with read state.
- `admin_actions`: audit log of every administrative decision.
- `site_settings`: editable public settings/content (founding year, support links, homepage text, legal text, FAQs, timeline).
- `performance_records`: showcase cards flagged verified or demonstration, with publish control.
- `education_progress`: completed/saved education modules per member.
- `telegram_updates`: processed Telegram update ids (webhook replay protection).

2. Security
- RLS on every table, four separate policies per table.
- Members read only their own rows; active admins can read everything.
- Requests, notifications and audit rows are written only by server-side functions (deny-by-default write policies).
- Browser profile creation is removed (profiles are created automatically at signup), closing a path where a
  client could insert its own profile with arbitrary balance or status.
- Visitors can read only active plans, published showcase records and site settings.

3. Important Notes
- Additive and idempotent. No data removed.
*/

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = 'plans' AND relnamespace = 'public'::regnamespace) THEN
    CREATE TABLE public.plans (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug text UNIQUE NOT NULL,
      name_ar text NOT NULL,
      name_en text NOT NULL,
      description_ar text NOT NULL DEFAULT '',
      description_en text NOT NULL DEFAULT '',
      price numeric(14, 2) CHECK (price IS NULL OR price >= 0),
      currency text NOT NULL DEFAULT 'SAR',
      duration_days integer NOT NULL DEFAULT 30 CHECK (duration_days BETWEEN 1 AND 3650),
      features_ar text[] NOT NULL DEFAULT '{}',
      features_en text[] NOT NULL DEFAULT '{}',
      limits_ar text NOT NULL DEFAULT '',
      limits_en text NOT NULL DEFAULT '',
      is_active boolean NOT NULL DEFAULT true,
      is_featured boolean NOT NULL DEFAULT false,
      sort_order integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_plan_id_fkey') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES public.plans(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note text,
  charged_amount numeric(14, 2),
  reviewed_by uuid,
  reviewed_via text,
  reviewed_at timestamptz,
  owner_notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subscription_requests_user_idx ON public.subscription_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS subscription_requests_status_idx ON public.subscription_requests (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.deposit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text UNIQUE NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric(14, 2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'SAR',
  method text NOT NULL,
  payer_reference text,
  proof_path text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'info_requested', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid,
  reviewed_via text,
  reviewed_at timestamptz,
  owner_notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS deposit_requests_user_idx ON public.deposit_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS deposit_requests_status_idx ON public.deposit_requests (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text UNIQUE NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric(14, 2) NOT NULL CHECK (amount > 0),
  fee numeric(14, 2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
  currency text NOT NULL DEFAULT 'SAR',
  method text NOT NULL,
  destination text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'processing', 'completed', 'rejected')),
  admin_note text,
  reviewed_by uuid,
  reviewed_via text,
  reviewed_at timestamptz,
  completed_at timestamptz,
  owner_notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS withdrawal_requests_user_idx ON public.withdrawal_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS withdrawal_requests_status_idx ON public.withdrawal_requests (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title_ar text NOT NULL,
  title_en text NOT NULL,
  body_ar text NOT NULL DEFAULT '',
  body_en text NOT NULL DEFAULT '',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON public.notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_label text NOT NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_actions_created_idx ON public.admin_actions (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_actions_target_idx ON public.admin_actions (target_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.performance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name text NOT NULL,
  country text NOT NULL DEFAULT '',
  country_flag text NOT NULL DEFAULT '',
  plan_name text NOT NULL DEFAULT '',
  membership_duration text NOT NULL DEFAULT '',
  period_label text NOT NULL DEFAULT '',
  return_pct numeric(8, 2),
  series numeric[] NOT NULL DEFAULT '{}',
  summary_ar text NOT NULL DEFAULT '',
  summary_en text NOT NULL DEFAULT '',
  is_verified boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.education_progress (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  module_key text NOT NULL CHECK (char_length(module_key) BETWEEN 1 AND 40),
  completed boolean NOT NULL DEFAULT false,
  saved boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module_key)
);

CREATE TABLE IF NOT EXISTS public.telegram_updates (
  update_id bigint PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposit_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_updates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;

REVOKE ALL ON public.plans, public.subscription_requests, public.deposit_requests, public.withdrawal_requests,
  public.notifications, public.admin_actions, public.site_settings, public.performance_records,
  public.education_progress, public.telegram_updates FROM anon, authenticated;

GRANT SELECT ON public.plans, public.site_settings, public.performance_records TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.plans, public.site_settings, public.performance_records TO authenticated;
GRANT SELECT ON public.subscription_requests, public.deposit_requests, public.withdrawal_requests,
  public.notifications, public.admin_actions TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
GRANT SELECT, DELETE ON public.education_progress TO authenticated;
GRANT INSERT (module_key, completed, saved), UPDATE (completed, saved, updated_at) ON public.education_progress TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.plans, public.subscription_requests, public.deposit_requests,
  public.withdrawal_requests, public.notifications, public.admin_actions, public.site_settings,
  public.performance_records, public.education_progress, public.telegram_updates TO service_role;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT
TO authenticated USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "Users can create own profile" ON public.profiles;
CREATE POLICY "Users can create own profile" ON public.profiles FOR INSERT
TO authenticated WITH CHECK (false);

DROP POLICY IF EXISTS "Public can read active plans" ON public.plans;
CREATE POLICY "Public can read active plans" ON public.plans FOR SELECT
TO anon, authenticated USING (is_active OR public.is_admin());
DROP POLICY IF EXISTS "Admins can create plans" ON public.plans;
CREATE POLICY "Admins can create plans" ON public.plans FOR INSERT
TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can update plans" ON public.plans;
CREATE POLICY "Admins can update plans" ON public.plans FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can delete plans" ON public.plans;
CREATE POLICY "Admins can delete plans" ON public.plans FOR DELETE
TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Read own subscription requests" ON public.subscription_requests;
CREATE POLICY "Read own subscription requests" ON public.subscription_requests FOR SELECT
TO authenticated USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Subscription inserts are server controlled" ON public.subscription_requests;
CREATE POLICY "Subscription inserts are server controlled" ON public.subscription_requests FOR INSERT
TO authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Subscription updates are server controlled" ON public.subscription_requests;
CREATE POLICY "Subscription updates are server controlled" ON public.subscription_requests FOR UPDATE
TO authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Subscription deletes are server controlled" ON public.subscription_requests;
CREATE POLICY "Subscription deletes are server controlled" ON public.subscription_requests FOR DELETE
TO authenticated USING (false);

DROP POLICY IF EXISTS "Read own deposits" ON public.deposit_requests;
CREATE POLICY "Read own deposits" ON public.deposit_requests FOR SELECT
TO authenticated USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Deposit inserts are server controlled" ON public.deposit_requests;
CREATE POLICY "Deposit inserts are server controlled" ON public.deposit_requests FOR INSERT
TO authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Deposit updates are server controlled" ON public.deposit_requests;
CREATE POLICY "Deposit updates are server controlled" ON public.deposit_requests FOR UPDATE
TO authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Deposit deletes are server controlled" ON public.deposit_requests;
CREATE POLICY "Deposit deletes are server controlled" ON public.deposit_requests FOR DELETE
TO authenticated USING (false);

DROP POLICY IF EXISTS "Read own withdrawals" ON public.withdrawal_requests;
CREATE POLICY "Read own withdrawals" ON public.withdrawal_requests FOR SELECT
TO authenticated USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Withdrawal inserts are server controlled" ON public.withdrawal_requests;
CREATE POLICY "Withdrawal inserts are server controlled" ON public.withdrawal_requests FOR INSERT
TO authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Withdrawal updates are server controlled" ON public.withdrawal_requests;
CREATE POLICY "Withdrawal updates are server controlled" ON public.withdrawal_requests FOR UPDATE
TO authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Withdrawal deletes are server controlled" ON public.withdrawal_requests;
CREATE POLICY "Withdrawal deletes are server controlled" ON public.withdrawal_requests FOR DELETE
TO authenticated USING (false);

DROP POLICY IF EXISTS "Read own notifications" ON public.notifications;
CREATE POLICY "Read own notifications" ON public.notifications FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Notification inserts are server controlled" ON public.notifications;
CREATE POLICY "Notification inserts are server controlled" ON public.notifications FOR INSERT
TO authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Mark own notifications read" ON public.notifications;
CREATE POLICY "Mark own notifications read" ON public.notifications FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Notification deletes are server controlled" ON public.notifications;
CREATE POLICY "Notification deletes are server controlled" ON public.notifications FOR DELETE
TO authenticated USING (false);

DROP POLICY IF EXISTS "Admins read audit log" ON public.admin_actions;
CREATE POLICY "Admins read audit log" ON public.admin_actions FOR SELECT
TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Audit inserts are server controlled" ON public.admin_actions;
CREATE POLICY "Audit inserts are server controlled" ON public.admin_actions FOR INSERT
TO authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Audit updates are blocked" ON public.admin_actions;
CREATE POLICY "Audit updates are blocked" ON public.admin_actions FOR UPDATE
TO authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Audit deletes are blocked" ON public.admin_actions;
CREATE POLICY "Audit deletes are blocked" ON public.admin_actions FOR DELETE
TO authenticated USING (false);

-- site_settings holds only public content; secrets never go here
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings" ON public.site_settings FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins can create settings" ON public.site_settings;
CREATE POLICY "Admins can create settings" ON public.site_settings FOR INSERT
TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can update settings" ON public.site_settings;
CREATE POLICY "Admins can update settings" ON public.site_settings FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can delete settings" ON public.site_settings;
CREATE POLICY "Admins can delete settings" ON public.site_settings FOR DELETE
TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Public can read published performance" ON public.performance_records;
CREATE POLICY "Public can read published performance" ON public.performance_records FOR SELECT
TO anon, authenticated USING (is_published OR public.is_admin());
DROP POLICY IF EXISTS "Admins can create performance" ON public.performance_records;
CREATE POLICY "Admins can create performance" ON public.performance_records FOR INSERT
TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can update performance" ON public.performance_records;
CREATE POLICY "Admins can update performance" ON public.performance_records FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can delete performance" ON public.performance_records;
CREATE POLICY "Admins can delete performance" ON public.performance_records FOR DELETE
TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Read own progress" ON public.education_progress;
CREATE POLICY "Read own progress" ON public.education_progress FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Create own progress" ON public.education_progress;
CREATE POLICY "Create own progress" ON public.education_progress FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Update own progress" ON public.education_progress;
CREATE POLICY "Update own progress" ON public.education_progress FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Delete own progress" ON public.education_progress;
CREATE POLICY "Delete own progress" ON public.education_progress FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Telegram updates select blocked" ON public.telegram_updates;
CREATE POLICY "Telegram updates select blocked" ON public.telegram_updates FOR SELECT
TO authenticated USING (false);
DROP POLICY IF EXISTS "Telegram updates insert blocked" ON public.telegram_updates;
CREATE POLICY "Telegram updates insert blocked" ON public.telegram_updates FOR INSERT
TO authenticated WITH CHECK (false);
DROP POLICY IF EXISTS "Telegram updates update blocked" ON public.telegram_updates;
CREATE POLICY "Telegram updates update blocked" ON public.telegram_updates FOR UPDATE
TO authenticated USING (false) WITH CHECK (false);
DROP POLICY IF EXISTS "Telegram updates delete blocked" ON public.telegram_updates;
CREATE POLICY "Telegram updates delete blocked" ON public.telegram_updates FOR DELETE
TO authenticated USING (false);
