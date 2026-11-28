/*
# Fix admin_review_request action-verb mapping so Telegram buttons work

1. Problem
- The function derived the decision verb with split_part(p_action, '_', 2).
  For 'approve_dep' that yields 'dep', but admin_review_deposit expects
  'approve' / 'reject' / 'request_info'. Same for withdrawals ('wd') and
  subscriptions ('sub'). Every Telegram approve/reject button therefore failed
  with "Invalid decision" / "Invalid status transition".
- Withdrawals additionally need the base verb translated into a status value
  ('approve' -> 'approved', 'reject' -> 'rejected').

2. Modified Functions
- `admin_review_request`: now normalizes p_action to a base decision
  (approve / reject / suspend / reactivate / request_info), accepting both the
  bare verbs and the '<verb>_<kind>' forms sent by the Telegram bot
  ('approve_dep', 'reject_wd', 'approve_account', ...), then translates the
  base verb to the withdrawal status name when the request is a withdrawal.

3. Security
- Unchanged: SECURITY DEFINER, locked search_path, service_role/is_admin()
  authorization, EXECUTE granted only to service_role, audit log via _log
  with the _staff_label() actor label and 'tg_' action prefix.
*/

CREATE OR REPLACE FUNCTION public.admin_review_request(p_request_id uuid, p_action text, p_note text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_kind text;
  v_base text;
  v_label text := public._staff_label();
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  v_base := CASE p_action
    WHEN 'approve' THEN 'approve'
    WHEN 'reject' THEN 'reject'
    WHEN 'suspend' THEN 'suspend'
    WHEN 'reactivate' THEN 'reactivate'
    WHEN 'request_info' THEN 'request_info'
    WHEN 'info_requested' THEN 'request_info'
    ELSE CASE
      WHEN p_action LIKE 'approve_%' THEN 'approve'
      WHEN p_action LIKE 'reject_%' THEN 'reject'
    END
  END;

  IF v_base IS NULL THEN
    RAISE EXCEPTION 'Unknown action';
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

  CASE v_kind
    WHEN 'deposit' THEN
      PERFORM public.admin_review_deposit(p_request_id, v_base, p_note);
    WHEN 'withdrawal' THEN
      PERFORM public.admin_update_withdrawal(
        p_request_id,
        CASE v_base WHEN 'approve' THEN 'approved' WHEN 'reject' THEN 'rejected' ELSE v_base END,
        p_note
      );
    WHEN 'subscription' THEN
      PERFORM public.admin_review_subscription(p_request_id, v_base, false, p_note);
    WHEN 'account' THEN
      PERFORM public.admin_review_account(p_request_id, v_base, p_note);
    ELSE
      RAISE EXCEPTION 'Unknown request kind';
  END CASE;

  PERFORM public._log(v_label, 'tg_' || v_kind || '_' || v_base, v_kind, p_request_id, jsonb_build_object('note', p_note));

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_review_request(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_request(uuid, text, text) TO service_role;
