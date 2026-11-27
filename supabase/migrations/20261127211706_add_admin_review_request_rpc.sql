/*
# Add admin_review_request — single entry point for Telegram review actions

1. Purpose
- The Telegram owner bot receives approve/reject button presses for deposits,
  withdrawals, subscriptions, and account approvals. The edge function runs with
  the service role key, which bypasses RLS, so a dedicated SECURITY DEFINER
  function with its own internal admin check is the safe mutation path.

2. New Functions
- `admin_review_request(p_request_id uuid, p_action text, p_note text)`
  Routes the action to the correct review logic:
  * deposit: approve / reject / request_info (via admin_review_deposit)
  * withdrawal: approve / reject (via admin_update_withdrawal)
  * subscription: approve / reject without wallet charge (via admin_review_subscription)
  * account: approve / reject (via admin_review_account)

3. Security
- SECURITY DEFINER, search_path locked to public.
- The first check re-validates the caller is an active admin through is_admin().
- Callable only by the service_role (the edge function); anon and authenticated
  have no EXECUTE grant, so members can never reach it from the browser.
- All state transitions, ledger entries, and member notifications stay inside the
  existing review functions, so amounts and balances are never client-supplied.

4. Notes
- If the request was already processed, the underlying function raises a clear
  exception, which the edge function surfaces as "already processed" to Telegram.
*/

CREATE OR REPLACE FUNCTION public.admin_review_request(p_request_id uuid, p_action text, p_note text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_kind text;
  v_action text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT kind INTO v_kind FROM public.review_intents
  WHERE request_id = p_request_id
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_kind IS NULL THEN
    -- Fall back to inferring the kind by looking the id up in each table.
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
  END IF;

  v_action := split_part(p_action, '_', 2);

  CASE v_kind
    WHEN 'deposit' THEN
      PERFORM public.admin_review_deposit(p_request_id, v_action, p_note);
    WHEN 'withdrawal' THEN
      PERFORM public.admin_update_withdrawal(p_request_id, v_action, p_note);
    WHEN 'subscription' THEN
      PERFORM public.admin_review_subscription(p_request_id, v_action, false, p_note);
    WHEN 'account' THEN
      PERFORM public.admin_review_account(p_request_id, v_action, p_note);
    ELSE
      RAISE EXCEPTION 'Unknown request kind';
  END CASE;

  UPDATE public.review_intents
  SET status = CASE WHEN split_part(p_action, '_', 1) = 'approve' THEN 'approved' ELSE 'rejected' END,
      decided_at = now(),
      decided_via = 'telegram'
  WHERE request_id = p_request_id AND status = 'sent';

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_review_request(uuid, text, text) FROM PUBLIC, anon, authenticated;
