/*
# Fix admin_review_request — drop dependency on a nonexistent review_intents table

1. Problem
- The first version of admin_review_request queried public.review_intents, a
  table that was never created, so every call would fail. This replaces the
  function with a version that infers the request kind directly from the four
  domain tables (deposit_requests, withdrawal_requests, subscription_requests,
  profiles) and records the decision in the existing admin_actions audit log.

2. Modified Functions
- `admin_review_request(p_request_id uuid, p_action text, p_note text)`: same
  behavior and signature, no review_intents dependency.

3. Security
- Unchanged: SECURITY DEFINER, search_path locked, is_admin() re-check inside,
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

  PERFORM public._log('telegram', v_kind || '_' || v_verb, v_kind, p_request_id, jsonb_build_object('note', p_note));

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_review_request(uuid, text, text) FROM PUBLIC, anon, authenticated;
