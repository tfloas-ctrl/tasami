/*
# Create private Tasami trading accounts

1. New Tables
- `profiles`: one private account profile per signed-in user.
- `profiles.id`: links the record to the built-in authenticated user and defaults from the active session.
- `profiles.display_name`: the only profile field the account owner can edit.
- `profiles.balance_sar`: administrator-controlled wallet balance in Saudi riyals.
- `profiles.daily_profit_sar`: administrator-controlled daily profit in Saudi riyals.
- `profiles.account_status`: pending, active, or paused account state controlled outside the browser.
- `profiles.active_package`: currently activated AI trading package.
- `profiles.activated_at`: timestamp of activation.
- `profiles.telegram_chat_id`: private operator mapping used by the Telegram control workflow.
- `profiles.created_at` and `profiles.updated_at`: account timestamps.
- `account_ledger`: private, append-only account balance events for audit history.
- `account_ledger.user_id`: owner of the account event, defaulted from the active session.
- `account_ledger.amount_sar`: signed balance change in Saudi riyals.
- `account_ledger.balance_after_sar`: balance after the operator action.
- `account_ledger.event_type`: funding, activation, package_change, profit, or adjustment.
- `account_ledger.note`: operator-facing audit note.
- `account_ledger.created_at`: event timestamp.

2. Security
- Row level security is enabled on both tables.
- Signed-in users can read only their own profile and ledger records.
- Signed-in users can create only their own initial profile row and change only their display name.
- Balance, profit, activation, package, Telegram mapping, and audit fields are not client-writable.
- Ledger records are not client-writable, editable, or deletable; privileged server-side automation can write them.
- Service role grants are included for the future Telegram operator workflow.
- Four separate CRUD policies are defined for each table with deny-by-default write rules where the browser must not write.

3. Important Notes
- The browser never decides whether an account is active or what its balance is.
- Telegram automation must use a server-side secret and the service role, never the public browser key.
- This migration is additive and idempotent. It does not delete or alter existing user data.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'عضو التسامي',
  balance_sar numeric(14, 2) NOT NULL DEFAULT 0 CHECK (balance_sar >= 0),
  daily_profit_sar numeric(14, 2) NOT NULL DEFAULT 0,
  account_status text NOT NULL DEFAULT 'pending' CHECK (account_status IN ('pending', 'active', 'paused')),
  active_package text,
  activated_at timestamptz,
  telegram_chat_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.account_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_sar numeric(14, 2) NOT NULL,
  balance_after_sar numeric(14, 2) NOT NULL CHECK (balance_after_sar >= 0),
  event_type text NOT NULL CHECK (event_type IN ('funding', 'activation', 'package_change', 'profit', 'adjustment')),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS account_ledger_user_created_idx
  ON public.account_ledger (user_id, created_at DESC);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_ledger ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.account_ledger FROM anon;
REVOKE UPDATE ON public.profiles FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.account_ledger FROM authenticated;

GRANT SELECT, INSERT (display_name), UPDATE (display_name) ON public.profiles TO authenticated;
GRANT SELECT ON public.account_ledger TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_ledger TO service_role;

DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can create own profile" ON public.profiles;
CREATE POLICY "Users can create own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can edit own display name" ON public.profiles;
CREATE POLICY "Users can edit own display name"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users cannot delete profiles" ON public.profiles;
CREATE POLICY "Users cannot delete profiles"
ON public.profiles FOR DELETE
TO authenticated
USING (false);

DROP POLICY IF EXISTS "Users can read own ledger" ON public.account_ledger;
CREATE POLICY "Users can read own ledger"
ON public.account_ledger FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Ledger writes are server controlled" ON public.account_ledger;
CREATE POLICY "Ledger writes are server controlled"
ON public.account_ledger FOR INSERT
TO authenticated
WITH CHECK (false);

DROP POLICY IF EXISTS "Ledger updates are server controlled" ON public.account_ledger;
CREATE POLICY "Ledger updates are server controlled"
ON public.account_ledger FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

DROP POLICY IF EXISTS "Ledger deletes are server controlled" ON public.account_ledger;
CREATE POLICY "Ledger deletes are server controlled"
ON public.account_ledger FOR DELETE
TO authenticated
USING (false);
