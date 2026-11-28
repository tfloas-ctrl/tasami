/*
# Restore EXECUTE on is_admin() for anon — RLS policies call it during reads

1. Problem
- Migration tighten_function_execute_grants revoked EXECUTE on is_admin() from
  PUBLIC and anon to silence a linter warning. But the SELECT policies on plans,
  performance_records, and site_settings call is_admin() during policy
  evaluation. An anonymous visitor's read therefore failed with
  "permission denied for function is_admin" (HTTP 401, code 42501), which the
  frontend surfaced as "تعذر تحميل الباقات الآن" and similar load failures.
  Signed-in users kept working because authenticated still had EXECUTE — the
  breakage only hit the public homepage before login.

2. Security changes
- GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated.
- This is safe: is_admin() is STABLE, reads only profiles (auth.uid() = id AND
  role = 'admin'), and auth.uid() is always null for anon, so the function
  returns false for every anonymous caller. It leaks nothing; it only unblocks
  policy evaluation. The linter warning is a false positive for this pattern —
  the function must be callable for the policies that reference it to work.

3. Notes
- No table, policy, or column changes. Reversible by revoking again.
*/

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
