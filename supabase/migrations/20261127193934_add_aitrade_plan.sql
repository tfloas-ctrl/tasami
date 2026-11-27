/*
# Add the AI TRADE membership plan

1. Changes
- Inserts a fourth plan `aitrade` (AI TRADE / باقة AI Trade) after ELITE, focused on AI-assisted market analysis tools.
- Price is left empty (NULL) so the site shows "pricing to be announced" until the owner sets it from the admin panel.
- Features describe analysis tools only; no profit or success-rate claims.
2. Security
- No policy or grant changes. Idempotent via ON CONFLICT (slug).
*/

INSERT INTO public.plans (slug, name_ar, name_en, description_ar, description_en, price, duration_days, features_ar, features_en, limits_ar, limits_en, is_featured, sort_order)
VALUES (
  'aitrade', 'باقة AI Trade', 'AI TRADE',
  'أدوات تحليل مدعومة بالذكاء الاصطناعي لقراءة حركة السوق ومتابعة الصفقات بوضوح.',
  'AI-assisted analysis tools to read market movement and follow trades with clarity.',
  NULL, 30,
  ARRAY['مساعد التداول الذكي AI Trader', 'تحليل الاتجاه والتذبذب بالذكاء الاصطناعي', 'لوحة متابعة الصفقات المفتوحة والمغلقة', 'تنبيهات فرص السوق', 'دعم مخصص عبر تليجرام'],
  ARRAY['AI Trader smart assistant', 'AI trend and volatility analysis', 'Open and closed trades tracking panel', 'Market opportunity alerts', 'Dedicated Telegram support'],
  'الإشارات أدوات مساعدة وليست ضماناً للربح؛ قد تحدث خسائر.',
  'Signals are supporting tools, not a guarantee of profit; losses can occur.',
  false, 4
)
ON CONFLICT (slug) DO NOTHING;
