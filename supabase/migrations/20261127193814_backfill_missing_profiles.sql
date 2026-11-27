/*
# Backfill missing member profiles

1. Purpose
- Some sign-ins were created before the automatic profile trigger existed, leaving them without a profile row.
  Such accounts got stuck on the "checking account status" screen.
2. Changes
- Inserts a pending profile (plus a "registration received" notification) for every auth user that has no profile.
- Uses registration metadata when present. Idempotent: users that already have a profile are untouched.
3. Security
- No policy or grant changes. New profiles start as `pending` and still require owner approval.
*/

INSERT INTO public.notifications (user_id, type, title_ar, title_en, body_ar, body_en)
SELECT u.id, 'account_registered', 'تم استلام طلب التسجيل', 'Registration received',
  'طلبك قيد المراجعة من فريق التسامي. سنبلغك فور اعتماده.',
  'Your request is being reviewed by the TASAMI team. We will notify you once approved.'
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id);

INSERT INTO public.profiles (id, email, full_name, display_name, phone, country_code, country)
SELECT u.id, u.email,
  left(NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''), 120),
  COALESCE(left(NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''), 120), 'عضو التسامي'),
  left(NULLIF(trim(u.raw_user_meta_data->>'phone'), ''), 30),
  left(NULLIF(trim(u.raw_user_meta_data->>'country_code'), ''), 8),
  left(NULLIF(trim(u.raw_user_meta_data->>'country'), ''), 80)
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
ON CONFLICT (id) DO NOTHING;

UPDATE public.profiles p SET email = u.email
FROM auth.users u
WHERE u.id = p.id AND p.email IS NULL;
