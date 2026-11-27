/*
# Fix admin_review_request audit log — actor_label must be a real staff label

1. Problem
- The previous version called public._log('telegram', ...) but _log inserts the
  label as actor_label and auth.uid() as actor_id; the literal 'telegram' as a
  label is inconsistent with the _staff_label convention used everywhere else.
- The call also used auth.uid() implicitly, which inside a service-role call is
  null; admin_actions.actor_id must stay null-safe and the label must say who
  acted.

2. Modified Functions
- `admin_review_request`: now logs with the same _staff_label() used by the
  other admin functions, with action prefixed 'tg_' so Telegram decisions are
  distinguishable in the audit trail.

3. Security
- Unchanged: SECURITY DEFINER, locked search_path, is_admin() re-check,
  EXECUTE granted only to service_role.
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
  IF NOT public.is_admin() THEN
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
