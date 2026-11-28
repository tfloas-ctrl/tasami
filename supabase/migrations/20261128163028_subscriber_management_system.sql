/*
# Subscriber management: performance, profit, messages, telegram linking

1. Rationale
The owner manages each subscriber individually: manual package assignment,
subscription extension/cancellation, per-subscriber performance & profit
figures (with history), and two-way messaging with subscribers through
Telegram. Subscribers must never be able to write their own performance,
balance or subscription data.

2. New tables
- `member_performance` — one row per member, owner-entered figures:
  starting_balance, profit_amount, profit_pct, loss_amount, performance_pct,
  daily_pct, weekly_pct, monthly_pct, total_pct, notes, updated_by, updated_at.
  This is display/reporting data entered by the owner — NOT verified trading data.
- `member_performance_history` — immutable snapshot per update (jsonb) so the
  member dashboard can chart progress and the owner can audit changes.
- `member_messages` — two-way messages: direction 'in' (member → owner) or
  'out' (owner → member), body, read_at.
- `telegram_link_codes` — short-lived one-time codes so a member can link
  their Telegram chat to their account from the bot (/link <code>).

3. Modified tables
- `profiles`: adds telegram_chat_id / telegram_username (idempotent) for
  subscriber → Telegram delivery.

4. Security
- RLS enabled on all four new tables. Members get SELECT on their own rows
  only; member_messages also allows INSERT of their own 'in' rows. No member
  UPDATE anywhere — performance/subscription writes go exclusively through
  SECURITY DEFINER functions that verify the caller is an admin (or the
  service role used by the Telegram bot).
- `admin_update_performance(p_user_id, p_data jsonb, p_note)`: validates
  allowed keys and numeric bounds server-side, upserts member_performance,
  snapshots to history, notifies the member, logs to admin_actions.
- `admin_manage_subscription(p_user_id, p_action, p_plan_id, p_days, p_expires_at)`:
  assign | activate | extend | set_expiry | cancel | reactivate. Validates
  action and inputs server-side, updates profiles, notifies the member, logs.
- `admin_send_member_message(p_user_id, p_body)`: stores an owner → member
  message and pushes an in-app notification.
- `create_telegram_link_code()`: authenticated members only; returns a
  10-minute single-use code. The bot consumes it server-side.
- All four admin_* functions revoke EXECUTE from PUBLIC/anon and grant to
  authenticated; they self-authorize (admin or service_role).
- Grants on new tables for authenticated (read own) and service_role (bot).

5. Notes
- Prices/profits are never fabricated here: all values start at 0 and are
  only ever set by an explicit owner action.
- member-facing surfaces must label this data as owner-entered.
*/

-- ---------- tables ----------

CREATE TABLE IF NOT EXISTS public.member_performance (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  starting_balance numeric NOT NULL DEFAULT 0 CHECK (starting_balance >= 0),
  profit_amount numeric NOT NULL DEFAULT 0 CHECK (profit_amount >= 0),
  profit_pct numeric NOT NULL DEFAULT 0,
  loss_amount numeric NOT NULL DEFAULT 0 CHECK (loss_amount >= 0),
  performance_pct numeric NOT NULL DEFAULT 0,
  daily_pct numeric NOT NULL DEFAULT 0,
  weekly_pct numeric NOT NULL DEFAULT 0,
  monthly_pct numeric NOT NULL DEFAULT 0,
  total_pct numeric NOT NULL DEFAULT 0,
  notes text,
  updated_by text NOT NULL DEFAULT 'owner',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.member_performance_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  snapshot jsonb NOT NULL,
  note text,
  created_label text NOT NULL DEFAULT 'owner',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.member_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  direction text NOT NULL CHECK (direction IN ('in', 'out')),
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 4000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.telegram_link_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS member_perf_history_user_idx ON public.member_performance_history (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS member_messages_user_idx ON public.member_messages (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS telegram_link_codes_code_idx ON public.telegram_link_codes (code);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS telegram_chat_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS telegram_username text;

-- ---------- RLS ----------

ALTER TABLE public.member_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_performance_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_link_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "perf_select_own" ON public.member_performance;
CREATE POLICY "perf_select_own" ON public.member_performance FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "perf_history_select_own" ON public.member_performance_history;
CREATE POLICY "perf_history_select_own" ON public.member_performance_history FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "messages_select_own" ON public.member_messages;
CREATE POLICY "messages_select_own" ON public.member_messages FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "messages_insert_own_in" ON public.member_messages;
CREATE POLICY "messages_insert_own_in" ON public.member_messages FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id AND direction = 'in');

DROP POLICY IF EXISTS "link_codes_select_own" ON public.telegram_link_codes;
CREATE POLICY "link_codes_select_own" ON public.telegram_link_codes FOR SELECT
TO authenticated USING (auth.uid() = user_id);

GRANT SELECT ON public.member_performance, public.member_performance_history, public.member_messages, public.telegram_link_codes TO authenticated;
GRANT INSERT (user_id, direction, body) ON public.member_messages TO authenticated;
GRANT ALL ON public.member_performance, public.member_performance_history, public.member_messages, public.telegram_link_codes TO service_role;

-- ---------- admin functions (owner / bot service role) ----------

CREATE OR REPLACE FUNCTION public.admin_update_performance(p_user_id uuid, p_data jsonb, p_note text DEFAULT NULL)
RETURNS public.member_performance
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_allowed text[] := ARRAY['starting_balance','profit_amount','profit_pct','loss_amount','performance_pct','daily_pct','weekly_pct','monthly_pct','total_pct'];
  v_key text;
  v_row public.member_performance;
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'Member not found';
  END IF;
  IF p_data IS NULL OR p_data = '{}'::jsonb THEN
    RAISE EXCEPTION 'Empty update';
  END IF;
  FOR v_key IN SELECT jsonb_object_keys(p_data) LOOP
    IF NOT (v_key = ANY (v_allowed)) THEN
      RAISE EXCEPTION 'Unknown field %', v_key;
    END IF;
    IF NOT jsonb_typeof(p_data -> v_key) = 'number' THEN
      RAISE EXCEPTION 'Field % must be a number', v_key;
    END IF;
    IF abs((p_data ->> v_key)::numeric) > 1000000000 THEN
      RAISE EXCEPTION 'Field % out of range', v_key;
    END IF;
  END LOOP;

  INSERT INTO public.member_performance (user_id) VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.member_performance SET
    starting_balance = COALESCE((p_data->>'starting_balance')::numeric, starting_balance),
    profit_amount = COALESCE((p_data->>'profit_amount')::numeric, profit_amount),
    profit_pct = COALESCE((p_data->>'profit_pct')::numeric, profit_pct),
    loss_amount = COALESCE((p_data->>'loss_amount')::numeric, loss_amount),
    performance_pct = COALESCE((p_data->>'performance_pct')::numeric, performance_pct),
    daily_pct = COALESCE((p_data->>'daily_pct')::numeric, daily_pct),
    weekly_pct = COALESCE((p_data->>'weekly_pct')::numeric, weekly_pct),
    monthly_pct = COALESCE((p_data->>'monthly_pct')::numeric, monthly_pct),
    total_pct = COALESCE((p_data->>'total_pct')::numeric, total_pct),
    notes = COALESCE(left(p_note, 500), notes),
    updated_by = 'owner',
    updated_at = now()
  WHERE user_id = p_user_id
  RETURNING * INTO v_row;

  INSERT INTO public.member_performance_history (user_id, snapshot, note, created_label)
  VALUES (p_user_id, to_jsonb(v_row), p_note, 'owner');

  PERFORM public._notify(p_user_id, 'performance_updated',
    'تحديث جديد على أدائك', 'Performance update',
    'قامت الإدارة بتحديث بيانات الأداء في لوحتك.', 'Administration updated your performance data.');

  PERFORM public._log('owner', 'performance_update', 'profile', p_user_id, p_data);
  RETURN v_row;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_manage_subscription(
  p_user_id uuid,
  p_action text,
  p_plan_id uuid DEFAULT NULL,
  p_days integer DEFAULT NULL,
  p_expires_at timestamptz DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_profile public.profiles;
  v_plan public.plans;
  v_expires timestamptz;
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  CASE p_action
    WHEN 'assign' THEN
      SELECT * INTO v_plan FROM public.plans WHERE id = p_plan_id AND is_active;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Plan unavailable';
      END IF;
      UPDATE public.profiles SET
        plan_id = v_plan.id, active_package = v_plan.name_ar,
        subscription_status = 'active', subscription_started_at = now(),
        subscription_expires_at = now() + make_interval(days => v_plan.duration_days),
        updated_at = now()
      WHERE id = p_user_id;
      v_expires := now() + make_interval(days => v_plan.duration_days);
    WHEN 'activate' THEN
      SELECT * INTO v_plan FROM public.plans WHERE id = v_profile.plan_id;
      IF v_profile.plan_id IS NULL OR NOT FOUND THEN
        RAISE EXCEPTION 'No plan to activate';
      END IF;
      v_expires := GREATEST(COALESCE(v_profile.subscription_expires_at, now()), now());
      UPDATE public.profiles SET subscription_status = 'active', updated_at = now() WHERE id = p_user_id;
    WHEN 'extend' THEN
      IF p_days IS NULL OR p_days < 1 OR p_days > 3650 THEN
        RAISE EXCEPTION 'Invalid days';
      END IF;
      SELECT * INTO v_plan FROM public.plans WHERE id = v_profile.plan_id;
      v_expires := GREATEST(COALESCE(v_profile.subscription_expires_at, now()), now()) + make_interval(days => p_days);
      UPDATE public.profiles SET subscription_status = 'active', subscription_expires_at = v_expires, updated_at = now() WHERE id = p_user_id;
    WHEN 'set_expiry' THEN
      IF p_expires_at IS NULL OR p_expires_at < now() - interval '1 day' THEN
        RAISE EXCEPTION 'Invalid expiry date';
      END IF;
      v_expires := p_expires_at;
      UPDATE public.profiles SET subscription_expires_at = p_expires_at, updated_at = now() WHERE id = p_user_id;
    WHEN 'cancel' THEN
      UPDATE public.profiles SET subscription_status = 'none', updated_at = now() WHERE id = p_user_id;
      v_expires := v_profile.subscription_expires_at;
    WHEN 'reactivate' THEN
      SELECT * INTO v_plan FROM public.plans WHERE id = v_profile.plan_id;
      IF v_profile.plan_id IS NULL OR NOT FOUND THEN
        RAISE EXCEPTION 'No plan to reactivate';
      END IF;
      IF v_profile.subscription_expires_at IS NULL OR v_profile.subscription_expires_at < now() THEN
        v_expires := now() + make_interval(days => v_plan.duration_days);
        UPDATE public.profiles SET subscription_expires_at = v_expires, updated_at = now() WHERE id = p_user_id;
      ELSE
        v_expires := v_profile.subscription_expires_at;
        UPDATE public.profiles SET subscription_status = 'active', updated_at = now() WHERE id = p_user_id;
      END IF;
    ELSE
      RAISE EXCEPTION 'Unknown action';
  END CASE;

  PERFORM public._notify(p_user_id, 'subscription_changed',
    'تحديث على اشتراكك', 'Subscription updated',
    'قامت الإدارة بتحديث باقتك. راجع لوحة التحكم للتفاصيل.', 'Administration updated your subscription. Check your dashboard.');

  PERFORM public._log('owner', 'subscription_' || p_action, 'profile', p_user_id,
    jsonb_build_object('plan_id', p_plan_id, 'days', p_days, 'expires_at', p_expires_at));
  RETURN COALESCE(to_char(v_expires, 'YYYY-MM-DD'), 'none');
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_send_member_message(p_user_id uuid, p_body text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF p_body IS NULL OR length(btrim(p_body)) < 1 OR length(btrim(p_body)) > 4000 THEN
    RAISE EXCEPTION 'Invalid message';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'Member not found';
  END IF;
  INSERT INTO public.member_messages (user_id, direction, body) VALUES (p_user_id, 'out', btrim(p_body));
  PERFORM public._notify(p_user_id, 'owner_message',
    'رسالة من الإدارة', 'Message from administration',
    left(btrim(p_body), 200), left(btrim(p_body), 200));
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_telegram_link_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := public._require_active_member();
  v_code text;
BEGIN
  DELETE FROM public.telegram_link_codes WHERE user_id = v_uid OR expires_at < now();
  LOOP
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.telegram_link_codes WHERE code = v_code);
  END LOOP;
  INSERT INTO public.telegram_link_codes (user_id, code, expires_at)
  VALUES (v_uid, v_code, now() + interval '10 minutes');
  RETURN v_code;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_update_performance(uuid, jsonb, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_manage_subscription(uuid, text, uuid, integer, timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_send_member_message(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_telegram_link_code() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_performance(uuid, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_manage_subscription(uuid, text, uuid, integer, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_send_member_message(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_telegram_link_code() TO authenticated;