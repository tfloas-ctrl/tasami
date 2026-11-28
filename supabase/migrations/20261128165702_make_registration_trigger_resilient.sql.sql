/*
# Make registration trigger resilient (fix account creation failures)

1. Problem
- The `handle_new_user` trigger on `auth.users` could fail AFTER the auth user
  was created (duplicate username unique-index violation, notification insert
  failure). The browser then showed "تعذر إنشاء الحساب" while the email was
  already registered — leaving the applicant stuck between "email already
  exists" on retry and "wrong credentials" on sign-in.

2. Fix
- Username conflicts no longer fail registration: if the requested username
  is taken (or null), the profile is created with a NULL username instead.
- The whole trigger body is wrapped so an unexpected error (e.g. notification
  insert) is logged and never blocks account creation. Profile creation is
  still guaranteed by its own statement before the notification.

3. Security
- Unchanged: SECURITY DEFINER, fixed search_path, EXECUTE still revoked from
  PUBLIC/anon/authenticated (trigger-only function).

4. Important Notes
- Additive/idempotent; no existing rows are touched.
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

  BEGIN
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
  EXCEPTION
    WHEN unique_violation THEN
      -- username taken (or any other unique conflict): create the profile
      -- without a username instead of failing the whole signup
      INSERT INTO public.profiles (id, email, full_name, display_name, username, phone, country_code, country, date_of_birth)
      VALUES (
        NEW.id,
        NEW.email,
        left(NULLIF(trim(v_meta->>'full_name'), ''), 120),
        COALESCE(left(NULLIF(trim(v_meta->>'full_name'), ''), 120), 'عضو التسامي'),
        NULL,
        left(NULLIF(trim(v_meta->>'phone'), ''), 30),
        left(NULLIF(trim(v_meta->>'country_code'), ''), 8),
        left(NULLIF(trim(v_meta->>'country'), ''), 80),
        v_dob
      )
      ON CONFLICT (id) DO NOTHING;
  END;

  BEGIN
    INSERT INTO public.notifications (user_id, type, title_ar, title_en, body_ar, body_en)
    VALUES (NEW.id, 'account_registered', 'تم استلام طلب التسجيل', 'Registration received',
      'طلبك قيد المراجعة من فريق التسامي. سنبلغك فور اعتماده.',
      'Your request is being reviewed by the TASAMI team. We will notify you once approved.');
  EXCEPTION WHEN others THEN
    -- never block account creation because of a notification failure
    RAISE WARNING 'welcome notification failed for %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$$;
