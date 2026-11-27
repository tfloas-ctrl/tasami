/*
# Add operator user lookup function

1. New Functions
- `operator_find_users(p_query text)`: searches accounts by email or display name and returns the operator-visible account summary (user id, email, display name, balance in SAR, account status, active package). Limited to 10 matches.
- This gives the Telegram operator workflow a safe way to resolve an email into the user id needed by `operator_account_change`, without exposing the auth user table to any client.

2. Security
- The function is SECURITY DEFINER with a fixed search_path and reads `auth.users` only server-side.
- EXECUTE is revoked from PUBLIC, anon, and authenticated. Only the service role (server-side automation with the secret key) can call it.
- No row level security changes; no existing data is modified.

3. Important Notes
- This migration is additive and idempotent. It does not delete or alter existing user data.
- The browser can never call this function: the public anon key and any signed-in user key are both rejected.
*/

CREATE OR REPLACE FUNCTION public.operator_find_users(p_query text)
RETURNS TABLE (
  user_id uuid,
  email text,
  display_name text,
  balance_sar numeric,
  account_status text,
  active_package text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    p.id,
    u.email,
    p.display_name,
    p.balance_sar,
    p.account_status,
    p.active_package
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE p_query IS NOT NULL
    AND (
      u.email ILIKE '%' || p_query || '%'
      OR p.display_name ILIKE '%' || p_query || '%'
    )
  ORDER BY p.created_at DESC
  LIMIT 10;
$$;

REVOKE EXECUTE ON FUNCTION public.operator_find_users(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.operator_find_users(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.operator_find_users(text) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.operator_find_users(text) TO service_role;
