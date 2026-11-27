/*
# Deposit proof storage and initial content

1. Storage
- Private bucket `deposit-proofs` (5 MB limit; JPEG, PNG, WEBP, PDF only).
- Members can upload only into their own folder (`<user id>/...`) and read only their own files.
- Active admins can read all proofs. Nobody can overwrite or delete proofs from the browser.

2. Seed data (inserted only if missing)
- Three membership plans: ESSENTIAL, ADVANCED, ELITE. Prices are intentionally EMPTY until the owner sets them.
- Site settings: founding year 2016 marked NOT verified, support links empty, withdrawal minimum/fee empty,
  homepage/legal content defaults, FAQs and timeline.
- Three performance showcase cards clearly flagged as demonstration data (not real members or results).

3. Important Notes
- Idempotent; existing values are never overwritten.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('deposit-proofs', 'deposit-proofs', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

DROP POLICY IF EXISTS "Members upload own deposit proofs" ON storage.objects;
CREATE POLICY "Members upload own deposit proofs" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'deposit-proofs' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Members read own deposit proofs" ON storage.objects;
CREATE POLICY "Members read own deposit proofs" ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'deposit-proofs' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));

DROP POLICY IF EXISTS "Deposit proofs cannot be modified" ON storage.objects;
CREATE POLICY "Deposit proofs cannot be modified" ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'deposit-proofs' AND false)
WITH CHECK (bucket_id = 'deposit-proofs' AND false);

DROP POLICY IF EXISTS "Deposit proofs cannot be deleted" ON storage.objects;
CREATE POLICY "Deposit proofs cannot be deleted" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'deposit-proofs' AND false);

INSERT INTO public.plans (slug, name_ar, name_en, description_ar, description_en, price, duration_days, features_ar, features_en, is_featured, sort_order)
VALUES
('essential', 'الأساسية', 'ESSENTIAL', 'بداية منظمة لفهم الأسواق وأدوات التحليل.', 'A structured start to understanding markets and analysis tools.', NULL, 30,
  ARRAY['الوصول الكامل لمسار التعليم', 'ملخصات سوق أسبوعية', 'لوحة عضو ومحفظة', 'دعم عبر تليجرام'],
  ARRAY['Full education track access', 'Weekly market summaries', 'Member dashboard and wallet', 'Telegram support'], false, 1),
('advanced', 'المتقدمة', 'ADVANCED', 'أدوات تحليل أعمق وتقارير أداء دورية.', 'Deeper analysis tools and periodic performance reports.', NULL, 30,
  ARRAY['كل مزايا الأساسية', 'أدوات TMF Intelligence التحليلية', 'تقارير أداء شهرية', 'تنبيهات السوق', 'أولوية في الدعم'],
  ARRAY['Everything in Essential', 'TMF Intelligence analysis tools', 'Monthly performance reports', 'Market alerts', 'Priority support'], true, 2),
('elite', 'النخبة', 'ELITE', 'تجربة خاصة بمتابعة مباشرة من الفريق.', 'A private experience with direct team follow-up.', NULL, 90,
  ARRAY['كل مزايا المتقدمة', 'جلسات مراجعة خاصة', 'إعدادات مخاطر مخصصة', 'مدير حساب مخصص'],
  ARRAY['Everything in Advanced', 'Private review sessions', 'Custom risk settings', 'Dedicated account manager'], false, 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.site_settings (key, value) VALUES
('founding_year', '2016'::jsonb),
('founding_verified', 'false'::jsonb),
('support_telegram_url', '""'::jsonb),
('support_hours', '{"ar": "الأحد – الخميس، 9 صباحاً – 6 مساءً (توقيت الرياض)", "en": "Sun – Thu, 9 AM – 6 PM (Riyadh time)"}'::jsonb),
('support_24_7', 'false'::jsonb),
('withdrawal_min', 'null'::jsonb),
('withdrawal_fee', 'null'::jsonb),
('withdrawal_processing', '{"ar": "", "en": ""}'::jsonb),
('deposit_methods', '["تحويل بنكي", "STC Pay", "USDT (TRC20)"]'::jsonb),
('deposit_instructions', '{"ar": "سيزودك فريق التسامي ببيانات التحويل المعتمدة عبر قناة الدعم الرسمية. لا تحوّل إلى أي حساب غير معتمد.", "en": "The TASAMI team will share the approved transfer details through the official support channel. Never transfer to an unverified account."}'::jsonb),
('currency', '"SAR"'::jsonb),
('maintenance_mode', 'false'::jsonb),
('market_data_source', '""'::jsonb),
('hero', '{"headline_ar": "التسامي.\nرؤية تتجاوز حدود الأسواق.", "headline_en": "TASAMI.\nA Vision Beyond the Markets.", "sub_ar": "منظومة تجمع المعرفة المالية، والتحليل المتقدم، والتكنولوجيا الذكية، في تجربة متطورة لعالم الأسواق.", "sub_en": "An ecosystem uniting financial knowledge, advanced analysis and intelligent technology in a refined experience of the markets."}'::jsonb),
('about', '{"mission_ar": "نؤمن أن القرار المالي الجيد يبدأ بالمعرفة. نبني منظومة تجمع التعليم والتحليل والتقنية بشفافية ووعي بالمخاطر.", "mission_en": "We believe good financial decisions start with knowledge. We build an ecosystem uniting education, analysis and technology with transparency and risk awareness."}'::jsonb),
('timeline', '[{"year": "2016", "title_ar": "البداية", "title_en": "The beginning", "body_ar": "انطلاق فكرة التسامي كمجتمع معرفي للأسواق.", "body_en": "TASAMI begins as a knowledge community for markets."}, {"year": "2020", "title_ar": "منهج تعليمي", "title_en": "Education track", "body_ar": "بناء مسار تعليمي منظم يركز على إدارة المخاطر.", "body_en": "A structured education track focused on risk management."}, {"year": "2024", "title_ar": "TMF Intelligence", "title_en": "TMF Intelligence", "body_ar": "بدء تطوير أدوات التحليل المدعومة بالذكاء الاصطناعي.", "body_en": "Development of AI-assisted analysis tools begins."}, {"year": "2026", "title_ar": "منصة التسامي", "title_en": "TASAMI platform", "body_ar": "إطلاق المنصة الرقمية المتكاملة للأعضاء.", "body_en": "Launch of the integrated digital member platform."}]'::jsonb),
('faqs', '[{"q_ar": "هل الأرباح مضمونة؟", "q_en": "Are profits guaranteed?", "a_ar": "لا. التداول ينطوي على مخاطر وقد تحدث خسائر. لا نضمن أي نتائج.", "a_en": "No. Trading involves risk and losses can occur. We guarantee no results."}, {"q_ar": "كيف يتم تفعيل حسابي؟", "q_en": "How is my account activated?", "a_ar": "بعد التسجيل يراجع فريق التسامي طلبك يدوياً، وتصلك رسالة عند الاعتماد.", "a_en": "After registration the TASAMI team reviews your request manually and notifies you once approved."}, {"q_ar": "متى يُضاف الإيداع إلى رصيدي؟", "q_en": "When is a deposit credited?", "a_ar": "فقط بعد أن يتحقق الفريق من وصول التحويل ويعتمده. رفع صورة الإيصال لا يعني الإضافة التلقائية.", "a_en": "Only after the team verifies receipt and approves it. Uploading a receipt does not credit funds automatically."}, {"q_ar": "كم يستغرق السحب؟", "q_en": "How long do withdrawals take?", "a_ar": "يمر الطلب بمراحل مراجعة وتنفيذ، ويُحدّث وضعه في لوحتك في كل مرحلة.", "a_en": "Requests pass through review and processing stages, with status updates in your dashboard."}, {"q_ar": "هل TMF Intelligence يتنبأ بالسوق؟", "q_en": "Does TMF Intelligence predict the market?", "a_ar": "لا. هو أداة مساعدة لقراءة البيانات وفهم السيناريوهات، وليس وسيلة تنبؤ مضمونة.", "a_en": "No. It is an aid for reading data and exploring scenarios, not a guaranteed prediction tool."}]'::jsonb),
('legal', '{"terms_ar": "", "terms_en": "", "privacy_ar": "", "privacy_en": "", "risk_ar": "", "risk_en": "", "subscription_ar": "", "subscription_en": "", "payments_ar": "", "payments_en": ""}'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.performance_records (display_name, country, country_flag, plan_name, membership_duration, period_label, return_pct, series, summary_ar, summary_en, is_verified, is_demo, is_published, sort_order)
SELECT * FROM (VALUES
  ('عضو توضيحي A', 'السعودية', 'SA', 'ADVANCED', '8 أشهر', 'نموذج — 6 أشهر', 6.4::numeric, ARRAY[100,101.2,99.8,102.5,103.1,101.9,104.6,106.4]::numeric[], 'بطاقة توضيحية لطريقة عرض الأداء. ليست بيانات عضو حقيقي.', 'Demonstration card showing how performance is displayed. Not real member data.', false, true, true, 1),
  ('عضو توضيحي B', 'الإمارات', 'AE', 'ELITE', 'سنة', 'نموذج — 12 شهراً', -2.1::numeric, ARRAY[100,98.4,99.1,97.2,96.8,98.9,97.5,97.9]::numeric[], 'مثال يوضح أن الفترات قد تنتهي بخسارة.', 'Example illustrating that periods can end in a loss.', false, true, true, 2),
  ('عضو توضيحي C', 'الكويت', 'KW', 'ESSENTIAL', '4 أشهر', 'نموذج — 3 أشهر', 3.2::numeric, ARRAY[100,100.6,101.8,100.9,102.2,103.2]::numeric[], 'بطاقة توضيحية. النتائج السابقة لا تضمن المستقبل.', 'Demonstration card. Past results do not guarantee future results.', false, true, true, 3)
) AS v(display_name, country, country_flag, plan_name, membership_duration, period_label, return_pct, series, summary_ar, summary_en, is_verified, is_demo, is_published, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.performance_records);
