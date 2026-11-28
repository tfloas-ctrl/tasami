/*
# Allow server-side (service role) calls to admin_review_request

1. Problem
- admin_review_request re-checks is_admin(), which resolves auth.uid() from the
  caller's JWT. The Telegram edge function calls it with the service role key,
  whose JWT has no user id, so is_admin() returned false and every Telegram
  button press would have failed with "Not authorized".

2. Modified Functions
- `admin_review_request`: callers authenticated as service_role (the trusted
  Telegram webhook host) are allowed through; browser roles still require a
  real active admin session.

3. Security
- The service role already bypasses RLS and holds EXECUTE by explicit grant;
  this only aligns the function's internal check with the existing pattern in
  _staff_label(), which already permits service_role.
- anon and authenticated remain unable to use it without an admin session.
*/

CREATE OR REPLACE FUNCTION public.admin_review_request(p_request_id uuid, p_action text, p_note text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_kind text;
  v_verb text;
  v_label text := public._staff_label();
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  IF EXISTS (SELECT 1 FROM public.deposit_requests WHERE id = p_request_id) THEN
    v_kind := 'deposit';
  ELSIF EXISTS (SELECT 1 FROM public.withdrawal_requests WHERE id = p_request_id) THEN
    v_kind := 'withdrawal';
  ELSIF EXISTS (SELECT 1 FROM public.subscription_requests WHERE id = p_request_id) THEN
    v_kind := 'subscription';
  ELSIF EXISTS (SELECT 1 FROM public.profiles WHERE id = p_request_id) THEN
    v_kind := 'account';
  ELSE
    RAISE EXCEPTION 'Request not found';
  END IF;

  v_verb := split_part(p_action, '_', 2);

  CASE v_kind
    WHEN 'deposit' THEN
      PERFORM public.admin_review_deposit(p_request_id, v_verb, p_note);
    WHEN 'withdrawal' THEN
      PERFORM public.admin_update_withdrawal(p_request_id, v_verb, p_note);
    WHEN 'subscription' THEN
      PERFORM public.admin_review_subscription(p_request_id, v_verb, false, p_note);
    WHEN 'account' THEN
      PERFORM public.admin_review_account(p_request_id, v_verb, p_note);
    ELSE
      RAISE EXCEPTION 'Unknown request kind';
  END CASE;

  PERFORM public._log(v_label, 'tg_' || v_kind || '_' || v_verb, v_kind, p_request_id, jsonb_build_object('note', p_note));

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_review_request(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_request(uuid, text, text) TO service_role;
