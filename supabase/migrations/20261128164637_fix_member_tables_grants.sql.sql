/*
# Fix missing GRANTs on subscriber-management tables

1. Problem
- The subscriber management migration created four tables but did not grant
  privileges to the `authenticated` role. Every query from the member
  dashboard against these tables failed with `42501 permission denied`,
  which made the dashboard show "تعذر تحميل بعض البيانات".

2. Tables fixed (read access for the signed-in member, owner-scoped by RLS)
- `member_performance`            → SELECT
- `member_performance_history`    → SELECT
- `member_messages`               → SELECT, plus INSERT (member → admin) and
  UPDATE restricted to the `read_at` column only (mark admin replies as
  read). RLS already limits every row to `auth.uid() = user_id`.
- `telegram_link_codes`           → SELECT

3. Functions fixed
- `create_telegram_link_code()`   → EXECUTE for `authenticated` (it was left
  without an explicit grant, so the Support tab link flow failed too).

4. Security notes
- No new policies are added and none are loosened: RLS policies from the
  original migration remain the only row gate. These grants only let the
  Data API reach rows the policies already allow.
- `service_role` keeps full access for the edge function (already granted).
- Note: the frontend tracks unread admin replies via `read_by_member_at`
  in code, but the actual column is `read_at`; the frontend must use
  `read_at` (fixed in the app code separately).
*/

GRANT SELECT ON public.member_performance TO authenticated;
GRANT SELECT ON public.member_performance_history TO authenticated;
GRANT SELECT ON public.member_messages TO authenticated;
GRANT INSERT ON public.member_messages TO authenticated;
GRANT UPDATE (read_at) ON public.member_messages TO authenticated;
GRANT SELECT ON public.telegram_link_codes TO authenticated;

REVOKE EXECUTE ON FUNCTION public.create_telegram_link_code() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_telegram_link_code() TO authenticated;
