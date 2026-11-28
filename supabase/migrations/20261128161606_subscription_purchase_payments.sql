/*
# Subscription purchase payments

1. Rationale
The platform sells four paid plans (100 / 150 / 200 / 246 SAR — the AI Trade
bot package is the 246 one). Members pay out-of-band via USDT crypto or a
Sawa transfer, upload a payment proof, and the owner approves the payment
from Telegram or the admin panel. Nothing is auto-activated: an approval
always requires an explicit owner action.

2. Modified tables
- `subscription_requests`: adds the payment surface of a request —
  `payment_method` ('usdt' | 'sawa'), `payment_reference` (USDT tx hash or
  Sawa transfer reference), `receipt_path` (storage path in the private
  `deposit-proofs` bucket, reused for subscription receipts). All nullable
  so legacy rows stay valid.

3. Security changes
- No new policies: `subscription_requests` already has RLS with
  owner-scoped SELECT/INSERT for members and admin-scoped UPDATE.
- Members never write these columns directly — the
  `request_subscription` SECURITY DEFINER function is the only write path.
- New site settings keys for the owner-configured payment channels:
  `usdt_wallet_address`, `usdt_network`, `usdt_rate_note`,
  `sawa_payment_number`, `sawa_payment_instructions` (bilingual). Empty
  defaults — the owner fills them from the admin panel; the checkout only
  shows a channel when it is configured.

4. Function changes
- `request_subscription(p_plan_id, p_payment_method, p_payment_reference,
  p_receipt_path)`: records the payment surface. Server-side validation:
  plan must be active and priced, method must be usdt/sawa, reference
  10-200 chars, the chosen channel must be configured in site_settings
  (an unconfigured channel cannot be submitted), receipt path must belong
  to the caller's own folder.
- `admin_review_subscription`: unchanged — approval activates the plan,
  sets start/expiry, notifies the member; rejection notifies the member.

5. Data changes
- Sets plan prices: الأساسية 100, المتقدمة 150, النخبة 200, AI Trade 246 SAR,
  matched by slug so replays are safe.
- Seeds the five payment settings keys.
*/

ALTER TABLE public.subscription_requests
  ADD COLUMN IF NOT EXISTS payment_method text,
  ADD COLUMN IF NOT EXISTS payment_reference text,
  ADD COLUMN IF NOT EXISTS receipt_path text;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscription_requests_payment_method_check') THEN
    ALTER TABLE public.subscription_requests
      ADD CONSTRAINT subscription_requests_payment_method_check
      CHECK (payment_method IN ('usdt', 'sawa'));
  END IF;
END $$;

COMMENT ON COLUMN public.subscription_requests.payment_method IS 'usdt | sawa — channel the member used to pay';
COMMENT ON COLUMN public.subscription_requests.payment_reference IS 'USDT tx hash or Sawa transfer reference provided by the member';
COMMENT ON COLUMN public.subscription_requests.receipt_path IS 'storage path of the uploaded payment receipt in the deposit-proofs bucket';

UPDATE public.plans SET price = 100 WHERE slug = 'essential' AND price IS NULL;
UPDATE public.plans SET price = 150 WHERE slug = 'advanced' AND price IS NULL;
UPDATE public.plans SET price = 200 WHERE slug = 'elite' AND price IS NULL;
UPDATE public.plans SET price = 246 WHERE slug = 'aitrade' AND price IS NULL;

INSERT INTO public.site_settings (key, value, updated_at) VALUES
  ('usdt_wallet_address', '""'::jsonb, now()),
  ('usdt_network', '""'::jsonb, now()),
  ('usdt_rate_note', '""'::jsonb, now()),
  ('sawa_payment_number', '""'::jsonb, now()),
  ('sawa_payment_instructions', '{"ar":"","en":""}'::jsonb, now())
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.request_subscription(
  p_plan_id uuid,
  p_payment_method text,
  p_payment_reference text,
  p_receipt_path text DEFAULT NULL
)
RETURNS subscription_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := public._require_active_member();
  v_row public.subscription_requests;
  v_plan public.plans;
  v_setting text;
BEGIN
  SELECT * INTO v_plan FROM public.plans WHERE id = p_plan_id AND is_active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Plan unavailable';
  END IF;
  IF v_plan.price IS NULL OR v_plan.price <= 0 THEN
    RAISE EXCEPTION 'Plan price not configured';
  END IF;

  IF p_payment_method NOT IN ('usdt', 'sawa') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  SELECT value #>> '{}' INTO v_setting FROM public.site_settings WHERE key = 'usdt_wallet_address';
  IF p_payment_method = 'usdt' AND COALESCE(v_setting, '') ~ '^\s*(""|null)?\s*$' THEN
    RAISE EXCEPTION 'USDT payments are not configured';
  END IF;

  SELECT value #>> '{}' INTO v_setting FROM public.site_settings WHERE key = 'sawa_payment_number';
  IF p_payment_method = 'sawa' AND COALESCE(v_setting, '') ~ '^\s*(""|null)?\s*$' THEN
    RAISE EXCEPTION 'Sawa payments are not configured';
  END IF;

  IF p_payment_reference IS NULL OR length(btrim(p_payment_reference)) < 10 OR length(btrim(p_payment_reference)) > 200 THEN
    RAISE EXCEPTION 'Invalid payment reference';
  END IF;

  IF p_receipt_path IS NOT NULL AND (p_receipt_path NOT LIKE v_uid::text || '/%' OR length(p_receipt_path) > 400) THEN
    RAISE EXCEPTION 'Invalid receipt';
  END IF;

  IF EXISTS (SELECT 1 FROM public.subscription_requests WHERE user_id = v_uid AND status = 'pending') THEN
    RAISE EXCEPTION 'Open subscription request exists';
  END IF;

  INSERT INTO public.subscription_requests (user_id, plan_id, payment_method, payment_reference, receipt_path)
  VALUES (v_uid, p_plan_id, p_payment_method, btrim(p_payment_reference), p_receipt_path)
  RETURNING * INTO v_row;

  UPDATE public.profiles
  SET subscription_status = CASE WHEN subscription_status = 'active' THEN 'active' ELSE 'pending' END
  WHERE id = v_uid;

  PERFORM public._notify(v_uid, 'subscription_requested', 'تم استلام طلب الاشتراك', 'Subscription request received',
    'سيراجع فريق التسامي طلبك قريباً.', 'The TASAMI team will review your request shortly.');
  RETURN v_row;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.request_subscription(uuid, text, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.request_subscription(uuid, text, text, text) FROM PUBLIC, anon;