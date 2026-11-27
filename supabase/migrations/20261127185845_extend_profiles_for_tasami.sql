/*
# Extend member profiles for TASAMI registration and roles

1. Modified Tables
- `profiles`: adds `email`, `full_name`, `username` (unique, case-insensitive), `phone`, `country_code`, `country`,
  `date_of_birth`, `role` (member/admin), `plan_id`, `subscription_status`, `subscription_started_at`,
  `subscription_expires_at`, `reviewed_at`, `review_note`, `owner_notified_at`.
- `account_status` now also allows `rejected` (pending = awaiting approval, active = approved, paused = suspended).
- `account_ledger`: adds `reference`; `event_type` also allows deposit, withdrawal, subscription.

2. New Functions
- `is_admin()`: true when the signed-in user is an active admin. Used by access policies.

3. Security
- Role, status, balance and review columns stay non-writable by the browser.

4. Important Notes
- Additive; existing rows keep their data. Widened CHECK constraints only allow more values.
*/

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country_code text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS date_of_birth date;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_id uuid;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subscription_status text NOT NULL DEFAULT 'none';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subscription_started_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subscription_expires_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS review_note text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS owner_notified_at timestamptz;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('member', 'admin'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_subscription_status_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_subscription_status_check CHECK (subscription_status IN ('none', 'pending', 'active', 'expired'));
  END IF;
END $$;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_account_status_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_account_status_check CHECK (account_status IN ('pending', 'active', 'paused', 'rejected'));

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_key ON public.profiles (lower(username));
CREATE INDEX IF NOT EXISTS profiles_status_idx ON public.profiles (account_status, created_at DESC);

UPDATE public.profiles p SET email = u.email FROM auth.users u WHERE u.id = p.id AND p.email IS NULL;

ALTER TABLE public.account_ledger ADD COLUMN IF NOT EXISTS reference text;
ALTER TABLE public.account_ledger DROP CONSTRAINT IF EXISTS account_ledger_event_type_check;
ALTER TABLE public.account_ledger ADD CONSTRAINT account_ledger_event_type_check
  CHECK (event_type IN ('funding', 'activation', 'package_change', 'profit', 'adjustment', 'deposit', 'withdrawal', 'subscription'));

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
