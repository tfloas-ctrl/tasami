/*
# TASAMI secure workflows

Plain English: all money movement and approvals happen here, on the server, so the browser can never
credit itself, skip approval, or overdraw.

1. Signup
- `handle_new_user` trigger: when someone registers, a profile is created automatically with their
  registration details and status `pending` (awaiting owner approval).

2. Member functions (signed-in users)
- `submit_deposit`: creates a pending deposit request with a unique reference (approved accounts only, max 3 open).
- `update_deposit_info`: lets a member answer an "information requested" deposit; puts it back to pending.
- `submit_withdrawal`: validates available balance under a row lock (balance minus open withdrawals),
  applies configured minimum and fee, allows one open withdrawal at a time.
- `request_subscription`: requests an active plan (one open request at a time).
- `mark_all_notifications_read`.

3. Admin / owner functions (active admins or the Telegram bot's server key)
- `admin_review_account`: approve / reject / suspend / reactivate with strict state transitions.
- `admin_review_deposit`: approve (credits balance exactly once), reject, or request info.
- `admin_update_withdrawal`: pending → under_review → approved → processing → completed, or rejected.
  Balance is deducted only on `completed`, never below zero.
- `admin_review_subscription`: approve (optionally charging the wallet) or reject.
- `admin_set_role`, `admin_broadcast`.
- Every admin action writes to `admin_actions` and notifies the member.

4. Security
- All functions are SECURITY DEFINER with a fixed search_path.
- Member functions derive the user from the session; admin functions verify the caller is an active admin
  or the service role. EXECUTE is revoked from anon everywhere; internal helpers are not callable by clients.
- Status changes are single atomic UPDATEs conditioned on the current status, preventing double approvals.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_dob date;
  v_username text := NULLIF(lower(trim(v_meta->>'username')), '');
BEGIN
  BEGIN
    v_dob := NULLIF(v_meta->>'date_of_birth', '')::date;
  EXCEPTION WHEN others THEN
    v_dob := NULL;
  END;

  IF v_username IS NOT NULL AND v_username !~ '^[a-z0-9_.]{3,30}$' THEN
    v_username := NULL;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, display_name, username, phone, country_code, country, date_of_birth)
  VALUES (
    NEW.id,
    NEW.email,
    left(NULLIF(trim(v_meta->>'full_name'), ''), 120),
    COALESCE(left(NULLIF(trim(v_meta->>'full_name'), ''), 120), 'عضو التسامي'),
    v_username,
    left(NULLIF(trim(v_meta->>'phone'), ''), 30),
    left(NULLIF(trim(v_meta->>'country_code'), ''), 8),
    left(NULLIF(trim(v_meta->>'country'), ''), 80),
    v_dob
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.notifications (user_id, type, title_ar, title_en, body_ar, body_en)
  VALUES (NEW.id, 'account_registered', 'تم استلام طلب التسجيل', 'Registration received',
    'طلبك قيد المراجعة من فريق التسامي. سنبلغك فور اعتماده.',
    'Your request is being reviewed by the TASAMI team. We will notify you once approved.');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- internal helpers
CREATE OR REPLACE FUNCTION public._staff_label()
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.role() = 'service_role' THEN
    RETURN 'telegram';
  END IF;
  IF public.is_admin() THEN
    RETURN 'admin';
  END IF;
  RAISE EXCEPTION 'Not authorized';
END;
$$;

CREATE OR REPLACE FUNCTION public._notify(p_user uuid, p_type text, p_title_ar text, p_title_en text, p_body_ar text, p_body_en text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO public.notifications (user_id, type, title_ar, title_en, body_ar, body_en)
  VALUES (p_user, p_type, p_title_ar, p_title_en, COALESCE(p_body_ar, ''), COALESCE(p_body_en, ''));
$$;

CREATE OR REPLACE FUNCTION public._log(p_label text, p_action text, p_target_type text, p_target uuid, p_details jsonb)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  INSERT INTO public.admin_actions (actor_id, actor_label, action, target_type, target_id, details)
  VALUES (auth.uid(), p_label, p_action, p_target_type, p_target, COALESCE(p_details, '{}'::jsonb));
$$;

CREATE OR REPLACE FUNCTION public._setting_numeric(p_key text)
RETURNS numeric
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE WHEN (value #>> '{}') ~ '^[0-9]+(\.[0-9]+)?$' THEN (value #>> '{}')::numeric ELSE NULL END
  FROM public.site_settings WHERE key = p_key;
$$;

CREATE OR REPLACE FUNCTION public._new_reference(p_prefix text)
RETURNS text
LANGUAGE sql
VOLATILE
SET search_path TO 'public'
AS $$
  SELECT p_prefix || '-' || to_char(now() AT TIME ZONE 'Asia/Riyadh', 'YYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
$$;

CREATE OR REPLACE FUNCTION public._require_active_member()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND account_status = 'active') THEN
    RAISE EXCEPTION 'Account not approved';
  END IF;
  RETURN v_uid;
END;
$$;

-- member: deposits
CREATE OR REPLACE FUNCTION public.submit_deposit(p_amount numeric, p_method text, p_payer_reference text DEFAULT NULL, p_proof_path text DEFAULT NULL)
RETURNS public.deposit_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := public._require_active_member();
  v_row public.deposit_requests;
BEGIN
  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 10000000 OR scale(p_amount) > 2 THEN
    RAISE EXCEPTION 'Invalid amount';
  END IF;
  IF p_method IS NULL OR char_length(trim(p_method)) NOT BETWEEN 2 AND 60 THEN
    RAISE EXCEPTION 'Invalid method';
  END IF;
  IF p_proof_path IS NOT NULL AND (split_part(p_proof_path, '/', 1) <> v_uid::text OR p_proof_path LIKE '%..%') THEN
    RAISE EXCEPTION 'Invalid proof file';
  END IF;
  IF (SELECT count(*) FROM public.deposit_requests WHERE user_id = v_uid AND status IN ('pending', 'info_requested')) >= 3 THEN
    RAISE EXCEPTION 'Too many open deposits';
  END IF;

  INSERT INTO public.deposit_requests (reference, user_id, amount, currency, method, payer_reference, proof_path)
  VALUES (public._new_reference('DEP'), v_uid, p_amount, 'SAR', trim(p_method), left(NULLIF(trim(p_payer_reference), ''), 120), p_proof_path)
  RETURNING * INTO v_row;

  PERFORM public._notify(v_uid, 'deposit_submitted', 'تم استلام طلب الإيداع', 'Deposit request received',
    'رقم المرجع ' || v_row.reference || ' — قيد المراجعة.', 'Reference ' || v_row.reference || ' — under review.');
  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_deposit_info(p_id uuid, p_payer_reference text, p_proof_path text DEFAULT NULL)
RETURNS public.deposit_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := public._require_active_member();
  v_row public.deposit_requests;
BEGIN
  IF p_proof_path IS NOT NULL AND (split_part(p_proof_path, '/', 1) <> v_uid::text OR p_proof_path LIKE '%..%') THEN
    RAISE EXCEPTION 'Invalid proof file';
  END IF;
  UPDATE public.deposit_requests
  SET payer_reference = COALESCE(left(NULLIF(trim(p_payer_reference), ''), 120), payer_reference),
      proof_path = COALESCE(p_proof_path, proof_path),
      status = 'pending',
      owner_notified_at = NULL,
      updated_at = now()
  WHERE id = p_id AND user_id = v_uid AND status = 'info_requested'
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Deposit cannot be updated';
  END IF;
  RETURN v_row;
END;
$$;

-- member: withdrawals
CREATE OR REPLACE FUNCTION public.submit_withdrawal(p_amount numeric, p_method text, p_destination text, p_notes text DEFAULT NULL)
RETURNS public.withdrawal_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := public._require_active_member();
  v_balance numeric;
  v_held numeric;
  v_min numeric := COALESCE(public._setting_numeric('withdrawal_min'), 0);
  v_fee numeric := COALESCE(public._setting_numeric('withdrawal_fee'), 0);
  v_row public.withdrawal_requests;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 10000000 OR scale(p_amount) > 2 THEN
    RAISE EXCEPTION 'Invalid amount';
  END IF;
  IF p_amount < v_min THEN
    RAISE EXCEPTION 'Below minimum withdrawal';
  END IF;
  IF p_method IS NULL OR char_length(trim(p_method)) NOT BETWEEN 2 AND 60 THEN
    RAISE EXCEPTION 'Invalid method';
  END IF;
  IF p_destination IS NULL OR char_length(trim(p_destination)) NOT BETWEEN 4 AND 200 THEN
    RAISE EXCEPTION 'Invalid destination';
  END IF;

  SELECT balance_sar INTO v_balance FROM public.profiles WHERE id = v_uid FOR UPDATE;

  IF EXISTS (SELECT 1 FROM public.withdrawal_requests WHERE user_id = v_uid AND status IN ('pending', 'under_review', 'approved', 'processing')) THEN
    RAISE EXCEPTION 'Open withdrawal exists';
  END IF;

  SELECT COALESCE(sum(amount + fee), 0) INTO v_held FROM public.withdrawal_requests
  WHERE user_id = v_uid AND status IN ('pending', 'under_review', 'approved', 'processing');

  IF p_amount + v_fee > v_balance - v_held THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  INSERT INTO public.withdrawal_requests (reference, user_id, amount, fee, currency, method, destination, notes)
  VALUES (public._new_reference('WDR'), v_uid, p_amount, v_fee, 'SAR', trim(p_method), trim(p_destination), left(NULLIF(trim(p_notes), ''), 500))
  RETURNING * INTO v_row;

  PERFORM public._notify(v_uid, 'withdrawal_submitted', 'تم استلام طلب السحب', 'Withdrawal request received',
    'رقم المرجع ' || v_row.reference || ' — قيد المراجعة.', 'Reference ' || v_row.reference || ' — under review.');
  RETURN v_row;
END;
$$;

-- member: subscriptions
CREATE OR REPLACE FUNCTION public.request_subscription(p_plan_id uuid)
RETURNS public.subscription_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_uid uuid := public._require_active_member();
  v_row public.subscription_requests;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.plans WHERE id = p_plan_id AND is_active) THEN
    RAISE EXCEPTION 'Plan unavailable';
  END IF;
  IF EXISTS (SELECT 1 FROM public.subscription_requests WHERE user_id = v_uid AND status = 'pending') THEN
    RAISE EXCEPTION 'Open subscription request exists';
  END IF;
  INSERT INTO public.subscription_requests (user_id, plan_id) VALUES (v_uid, p_plan_id) RETURNING * INTO v_row;
  UPDATE public.profiles SET subscription_status = CASE WHEN subscription_status = 'active' THEN 'active' ELSE 'pending' END WHERE id = v_uid;
  PERFORM public._notify(v_uid, 'subscription_requested', 'تم استلام طلب الاشتراك', 'Subscription request received',
    'سيراجع فريق التسامي طلبك قريباً.', 'The TASAMI team will review your request shortly.');
  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  UPDATE public.notifications SET read_at = now() WHERE user_id = auth.uid() AND read_at IS NULL;
$$;

-- admin: accounts
CREATE OR REPLACE FUNCTION public.admin_review_account(p_user_id uuid, p_decision text, p_note text DEFAULT NULL)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_label text := public._staff_label();
  v_from text[];
  v_to text;
  v_row public.profiles;
BEGIN
  CASE p_decision
    WHEN 'approve' THEN v_from := ARRAY['pending', 'rejected']; v_to := 'active';
    WHEN 'reject' THEN v_from := ARRAY['pending']; v_to := 'rejected';
    WHEN 'suspend' THEN v_from := ARRAY['active']; v_to := 'paused';
    WHEN 'reactivate' THEN v_from := ARRAY['paused']; v_to := 'active';
    ELSE RAISE EXCEPTION 'Invalid decision';
  END CASE;

  IF p_user_id = auth.uid() AND p_decision IN ('reject', 'suspend') THEN
    RAISE EXCEPTION 'Cannot change own account';
  END IF;

  UPDATE public.profiles
  SET account_status = v_to,
      reviewed_at = now(),
      review_note = left(p_note, 500),
      activated_at = CASE WHEN v_to = 'active' THEN COALESCE(activated_at, now()) ELSE activated_at END,
      updated_at = now()
  WHERE id = p_user_id AND account_status = ANY (v_from)
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Account already processed or invalid state';
  END IF;

  PERFORM public._log(v_label, 'account_' || p_decision, 'profile', p_user_id, jsonb_build_object('note', p_note, 'status', v_to));
  PERFORM public._notify(p_user_id, 'account_' || p_decision,
    CASE v_to WHEN 'active' THEN 'تم تفعيل حسابك' WHEN 'rejected' THEN 'تعذر اعتماد طلبك' ELSE 'تم إيقاف حسابك مؤقتاً' END,
    CASE v_to WHEN 'active' THEN 'Your account is active' WHEN 'rejected' THEN 'Your request was not approved' ELSE 'Your account is suspended' END,
    COALESCE(p_note, CASE v_to WHEN 'active' THEN 'مرحباً بك في التسامي. يمكنك الآن استخدام لوحة العضو.' ELSE 'للاستفسار تواصل مع دعم التسامي.' END),
    COALESCE(p_note, CASE v_to WHEN 'active' THEN 'Welcome to TASAMI. Your member dashboard is now available.' ELSE 'Please contact TASAMI support for details.' END));
  RETURN v_row;
END;
$$;

-- admin: deposits
CREATE OR REPLACE FUNCTION public.admin_review_deposit(p_id uuid, p_decision text, p_note text DEFAULT NULL)
RETURNS public.deposit_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_label text := public._staff_label();
  v_to text;
  v_row public.deposit_requests;
  v_balance numeric;
BEGIN
  v_to := CASE p_decision WHEN 'approve' THEN 'approved' WHEN 'reject' THEN 'rejected' WHEN 'request_info' THEN 'info_requested' ELSE NULL END;
  IF v_to IS NULL THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  UPDATE public.deposit_requests
  SET status = v_to, admin_note = left(p_note, 500), reviewed_by = auth.uid(), reviewed_via = v_label,
      reviewed_at = now(), updated_at = now()
  WHERE id = p_id
    AND status = ANY (CASE WHEN v_to = 'info_requested' THEN ARRAY['pending'] ELSE ARRAY['pending', 'info_requested'] END)
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Deposit already processed or invalid state';
  END IF;

  IF v_to = 'approved' THEN
    UPDATE public.profiles SET balance_sar = balance_sar + v_row.amount, updated_at = now()
    WHERE id = v_row.user_id RETURNING balance_sar INTO v_balance;
    INSERT INTO public.account_ledger (user_id, amount_sar, balance_after_sar, event_type, note, reference)
    VALUES (v_row.user_id, v_row.amount, v_balance, 'deposit', 'Deposit approved', v_row.reference);
  END IF;

  PERFORM public._log(v_label, 'deposit_' || p_decision, 'deposit', p_id, jsonb_build_object('reference', v_row.reference, 'amount', v_row.amount, 'note', p_note));
  PERFORM public._notify(v_row.user_id, 'deposit_' || v_to,
    CASE v_to WHEN 'approved' THEN 'تم اعتماد الإيداع' WHEN 'rejected' THEN 'تم رفض طلب الإيداع' ELSE 'مطلوب معلومات إضافية للإيداع' END,
    CASE v_to WHEN 'approved' THEN 'Deposit approved' WHEN 'rejected' THEN 'Deposit rejected' ELSE 'More information needed for your deposit' END,
    v_row.reference || COALESCE(' — ' || p_note, ''), v_row.reference || COALESCE(' — ' || p_note, ''));
  RETURN v_row;
END;
$$;

-- admin: withdrawals
CREATE OR REPLACE FUNCTION public.admin_update_withdrawal(p_id uuid, p_status text, p_note text DEFAULT NULL)
RETURNS public.withdrawal_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_label text := public._staff_label();
  v_current public.withdrawal_requests;
  v_row public.withdrawal_requests;
  v_allowed text[];
  v_balance numeric;
BEGIN
  SELECT * INTO v_current FROM public.withdrawal_requests WHERE id = p_id FOR UPDATE;
  IF v_current.id IS NULL THEN
    RAISE EXCEPTION 'Withdrawal not found';
  END IF;

  v_allowed := CASE v_current.status
    WHEN 'pending' THEN ARRAY['under_review', 'approved', 'rejected']
    WHEN 'under_review' THEN ARRAY['approved', 'rejected']
    WHEN 'approved' THEN ARRAY['processing', 'rejected']
    WHEN 'processing' THEN ARRAY['completed', 'rejected']
    ELSE ARRAY[]::text[] END;

  IF NOT (p_status = ANY (v_allowed)) THEN
    RAISE EXCEPTION 'Invalid status transition';
  END IF;

  IF p_status = 'completed' THEN
    SELECT balance_sar INTO v_balance FROM public.profiles WHERE id = v_current.user_id FOR UPDATE;
    IF v_balance < v_current.amount + v_current.fee THEN
      RAISE EXCEPTION 'Insufficient balance to complete';
    END IF;
    UPDATE public.profiles SET balance_sar = balance_sar - (v_current.amount + v_current.fee), updated_at = now()
    WHERE id = v_current.user_id RETURNING balance_sar INTO v_balance;
    INSERT INTO public.account_ledger (user_id, amount_sar, balance_after_sar, event_type, note, reference)
    VALUES (v_current.user_id, -(v_current.amount + v_current.fee), v_balance, 'withdrawal', 'Withdrawal completed', v_current.reference);
  END IF;

  UPDATE public.withdrawal_requests
  SET status = p_status, admin_note = COALESCE(left(p_note, 500), admin_note), reviewed_by = auth.uid(),
      reviewed_via = v_label, reviewed_at = now(), updated_at = now(),
      completed_at = CASE WHEN p_status = 'completed' THEN now() ELSE completed_at END
  WHERE id = p_id AND status = v_current.status
  RETURNING * INTO v_row;

  PERFORM public._log(v_label, 'withdrawal_' || p_status, 'withdrawal', p_id, jsonb_build_object('reference', v_row.reference, 'amount', v_row.amount, 'from', v_current.status, 'note', p_note));
  PERFORM public._notify(v_row.user_id, 'withdrawal_' || p_status, 'تحديث على طلب السحب', 'Withdrawal update',
    v_row.reference || ' — ' || CASE p_status WHEN 'under_review' THEN 'قيد المراجعة' WHEN 'approved' THEN 'تمت الموافقة' WHEN 'processing' THEN 'قيد التنفيذ' WHEN 'completed' THEN 'مكتمل' ELSE 'مرفوض' END || COALESCE(' — ' || p_note, ''),
    v_row.reference || ' — ' || replace(p_status, '_', ' ') || COALESCE(' — ' || p_note, ''));
  RETURN v_row;
END;
$$;

-- admin: subscriptions
CREATE OR REPLACE FUNCTION public.admin_review_subscription(p_id uuid, p_decision text, p_charge_wallet boolean DEFAULT false, p_note text DEFAULT NULL)
RETURNS public.subscription_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_label text := public._staff_label();
  v_row public.subscription_requests;
  v_plan public.plans;
  v_balance numeric;
  v_charge numeric;
BEGIN
  IF p_decision NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  UPDATE public.subscription_requests
  SET status = CASE WHEN p_decision = 'approve' THEN 'approved' ELSE 'rejected' END,
      admin_note = left(p_note, 500), reviewed_by = auth.uid(), reviewed_via = v_label, reviewed_at = now()
  WHERE id = p_id AND status = 'pending'
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'Subscription already processed';
  END IF;

  SELECT * INTO v_plan FROM public.plans WHERE id = v_row.plan_id;

  IF p_decision = 'approve' THEN
    v_charge := CASE WHEN p_charge_wallet THEN COALESCE(v_plan.price, 0) ELSE 0 END;
    SELECT balance_sar INTO v_balance FROM public.profiles WHERE id = v_row.user_id FOR UPDATE;
    IF v_charge > 0 THEN
      IF v_balance < v_charge THEN
        RAISE EXCEPTION 'Insufficient balance for subscription';
      END IF;
      UPDATE public.profiles SET balance_sar = balance_sar - v_charge WHERE id = v_row.user_id RETURNING balance_sar INTO v_balance;
      INSERT INTO public.account_ledger (user_id, amount_sar, balance_after_sar, event_type, note, reference)
      VALUES (v_row.user_id, -v_charge, v_balance, 'subscription', 'Subscription: ' || v_plan.name_en, 'SUB-' || upper(substr(replace(v_row.id::text, '-', ''), 1, 8)));
      UPDATE public.subscription_requests SET charged_amount = v_charge WHERE id = p_id;
    END IF;
    UPDATE public.profiles
    SET plan_id = v_plan.id, active_package = v_plan.name_ar, subscription_status = 'active',
        subscription_started_at = now(), subscription_expires_at = now() + make_interval(days => v_plan.duration_days),
        updated_at = now()
    WHERE id = v_row.user_id;
  ELSE
    UPDATE public.profiles SET subscription_status = CASE WHEN subscription_status = 'pending' THEN 'none' ELSE subscription_status END
    WHERE id = v_row.user_id;
  END IF;

  PERFORM public._log(v_label, 'subscription_' || p_decision, 'subscription', p_id, jsonb_build_object('plan', v_plan.slug, 'charged', v_charge, 'note', p_note));
  PERFORM public._notify(v_row.user_id, 'subscription_' || p_decision,
    CASE WHEN p_decision = 'approve' THEN 'تم تفعيل اشتراكك' ELSE 'تعذر اعتماد طلب الاشتراك' END,
    CASE WHEN p_decision = 'approve' THEN 'Your subscription is active' ELSE 'Subscription request not approved' END,
    v_plan.name_ar || COALESCE(' — ' || p_note, ''), v_plan.name_en || COALESCE(' — ' || p_note, ''));
  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_role(p_user_id uuid, p_role text)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_label text := public._staff_label();
  v_row public.profiles;
BEGIN
  IF p_role NOT IN ('member', 'admin') THEN
    RAISE EXCEPTION 'Invalid role';
  END IF;
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot change own role';
  END IF;
  UPDATE public.profiles SET role = p_role, updated_at = now() WHERE id = p_user_id RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  PERFORM public._log(v_label, 'role_' || p_role, 'profile', p_user_id, '{}'::jsonb);
  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_broadcast(p_title_ar text, p_title_en text, p_body_ar text, p_body_en text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_label text := public._staff_label();
  v_count integer;
BEGIN
  IF char_length(COALESCE(p_title_ar, '')) NOT BETWEEN 2 AND 140 OR char_length(COALESCE(p_title_en, '')) NOT BETWEEN 2 AND 140 THEN
    RAISE EXCEPTION 'Invalid title';
  END IF;
  INSERT INTO public.notifications (user_id, type, title_ar, title_en, body_ar, body_en)
  SELECT id, 'announcement', p_title_ar, p_title_en, left(COALESCE(p_body_ar, ''), 1000), left(COALESCE(p_body_en, ''), 1000)
  FROM public.profiles WHERE account_status = 'active';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  PERFORM public._log(v_label, 'broadcast', 'notification', NULL, jsonb_build_object('title', p_title_en, 'recipients', v_count));
  RETURN v_count;
END;
$$;

-- execute grants
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._staff_label() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._notify(uuid, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._log(text, text, text, uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._setting_numeric(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._new_reference(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public._require_active_member() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.submit_deposit(numeric, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_deposit_info(uuid, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.submit_withdrawal(numeric, text, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.request_subscription(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.mark_all_notifications_read() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_account(uuid, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_deposit(uuid, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_update_withdrawal(uuid, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_subscription(uuid, text, boolean, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_set_role(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_broadcast(text, text, text, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.submit_deposit(numeric, text, text, text), public.update_deposit_info(uuid, text, text),
  public.submit_withdrawal(numeric, text, text, text), public.request_subscription(uuid),
  public.mark_all_notifications_read(), public.admin_review_account(uuid, text, text),
  public.admin_review_deposit(uuid, text, text), public.admin_update_withdrawal(uuid, text, text),
  public.admin_review_subscription(uuid, text, boolean, text), public.admin_set_role(uuid, text),
  public.admin_broadcast(text, text, text, text) TO authenticated, service_role;
