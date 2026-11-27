/*
# Tighten EXECUTE grants on helper functions

1. Purpose
- Close security advisor warnings for functions that should never be reachable
  through the public Data API by just anyone.

2. Security changes
- `is_admin()`: revoke from PUBLIC and anon (it is SECURITY DEFINER and
  callable without signing in). The frontend uses the profiles row directly to
  decide which UI to show; RLS remains the real enforcement everywhere.
- `mark_all_notifications_read()`: keep for authenticated (legitimate member
  RPC), revoke from PUBLIC/anon only.

3. Notes
- The admin_* functions intentionally keep their authenticated EXECUTE grants:
  every one of them re-checks is_admin() internally, so a non-admin caller gets
  "Not authorized". Revoking authenticated access would break the admin
  dashboard, which calls these RPCs from the browser as the signed-in admin.
*/

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.mark_all_notifications_read() FROM PUBLIC, anon;
