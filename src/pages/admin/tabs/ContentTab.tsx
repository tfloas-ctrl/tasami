import { useLang } from '@/lib/i18n';
import { BilingualField, TextField } from '../shared/fields';
import { Notice, PageHeader, Toggle } from '../shared/ui';
import { SettingsGroup, useSettingDraft, useSettingsSaver } from '../shared/settingsDraft';
import { FaqGroup, LegalGroup, TimelineGroup } from './ContentLists';

function HeroGroup() {
  const { t } = useLang();
  const hero = useSettingDraft('hero');
  const { commit, pending } = useSettingsSaver();
  const d = hero.draft;
  return (
    <SettingsGroup title={t('واجهة الصفحة الرئيسية', 'Homepage hero')} description={t('السطر الجديد في العنوان يُعرض كسطر منفصل.', 'A line break in the headline is shown as a separate line.')}
      dirty={hero.dirty} pending={pending} onSave={() => commit([['hero', d]])}>
      <BilingualField label={t('العنوان الرئيسي', 'Headline')} ar={d.headline_ar} en={d.headline_en} rows={2} onChange={(v) => hero.setDraft({ ...d, headline_ar: v.ar, headline_en: v.en })} />
      <BilingualField label={t('النص الفرعي', 'Subheading')} ar={d.sub_ar} en={d.sub_en} rows={3} onChange={(v) => hero.setDraft({ ...d, sub_ar: v.ar, sub_en: v.en })} />
    </SettingsGroup>
  );
}

function AboutGroup() {
  const { t } = useLang();
  const about = useSettingDraft('about');
  const { commit, pending } = useSettingsSaver();
  const d = about.draft;
  return (
    <SettingsGroup title={t('من نحن', 'About')} dirty={about.dirty} pending={pending} onSave={() => commit([['about', d]])}>
      <BilingualField label={t('الرسالة', 'Mission')} ar={d.mission_ar} en={d.mission_en} rows={4} onChange={(v) => about.setDraft({ ...d, mission_ar: v.ar, mission_en: v.en })} />
    </SettingsGroup>
  );
}

function FoundingGroup() {
  const { t } = useLang();
  const year = useSettingDraft('founding_year');
  const verified = useSettingDraft('founding_verified');
  const { commit, pending } = useSettingsSaver();
  const valid = /^(19|20)\d{2}$/.test(String(year.draft ?? '').trim());
  return (
    <SettingsGroup title={t('سنة التأسيس', 'Founding year')} dirty={year.dirty || verified.dirty} pending={pending}
      error={valid ? null : t('أدخل سنة من 4 أرقام.', 'Enter a 4-digit year.')}
      onSave={() => commit([['founding_year', String(year.draft).trim()], ['founding_verified', verified.draft]])}>
      <div className="grid gap-5 sm:grid-cols-2 sm:items-start">
        <TextField label={t('السنة', 'Year')} value={String(year.draft ?? '')} onChange={(v) => year.setDraft(v)} inputMode="numeric" dir="ltr" />
        <Toggle checked={!!verified.draft} onChange={(v) => verified.setDraft(v)} label={t('سنة موثقة', 'Verified year')}
          hint={t('عند التفعيل تُعرض السنة للعامة كحقيقة ("منذ 2016"). عند الإيقاف تُعرض بصياغة غير قاطعة أو تُخفى.', 'When on, the year is shown publicly as fact ("since 2016"). When off, it is shown with non-definitive wording or hidden.')} />
      </div>
      <Notice tone="info">{t('فعّل التوثيق فقط إذا كانت لديك مستندات تثبت سنة التأسيس (سجل تجاري أو ما يعادله).', 'Only enable verification if you have documents proving the founding year (commercial registration or equivalent).')}</Notice>
    </SettingsGroup>
  );
}

function SupportGroup() {
  const { t } = useLang();
  const url = useSettingDraft('support_telegram_url');
  const hours = useSettingDraft('support_hours');
  const always = useSettingDraft('support_24_7');
  const { commit, pending } = useSettingsSaver();
  const link = String(url.draft ?? '').trim();
  const valid = !link || /^https:\/\/t\.me\/[A-Za-z0-9_+/-]{3,}$/.test(link);
  const h = hours.draft ?? { ar: '', en: '' };
  return (
    <SettingsGroup title={t('الدعم', 'Support')} description={t('قناة الدعم الرسمية وأوقات العمل المعروضة للأعضاء والزوار.', 'The official support channel and hours shown to members and visitors.')}
      dirty={url.dirty || hours.dirty || always.dirty} pending={pending} error={valid ? null : t('يجب أن يبدأ الرابط بـ https://t.me/', 'Link must start with https://t.me/')}
      onSave={() => commit([['support_telegram_url', link], ['support_hours', h], ['support_24_7', always.draft]])}>
      <TextField label={t('رابط تيليجرام للدعم', 'Support Telegram link')} value={String(url.draft ?? '')} onChange={(v) => url.setDraft(v)} dir="ltr" placeholder="https://t.me/your_support"
        hint={t('اتركه فارغاً لإخفاء زر الدعم.', 'Leave empty to hide the support button.')} />
      <BilingualField label={t('أوقات الدعم', 'Support hours')} ar={h.ar} en={h.en} onChange={(v) => hours.setDraft(v)} />
      <Toggle checked={!!always.draft} onChange={(v) => always.setDraft(v)} label={t('دعم على مدار الساعة', '24/7 support')}
        hint={t('سيظهر وسم "24/7" بدلاً من أوقات العمل.', 'A "24/7" label replaces the support hours.')} />
      {always.draft && <Notice>{t('فعّل هذا الخيار فقط إذا كان هناك فريق يرد فعلياً على مدار الساعة. الوعود غير الواقعية تضر بالثقة.', 'Only enable this if a team genuinely responds around the clock. Unrealistic promises damage trust.')}</Notice>}
    </SettingsGroup>
  );
}

export default function ContentTab() {
  const { t } = useLang();
  return (
    <>
      <PageHeader eyebrow={t('إدارة المحتوى', 'Content management')} title={t('المحتوى', 'Content')}
        description={t('حرر نصوص الموقع العام. تُحفظ كل مجموعة بشكل مستقل وتظهر فوراً للزوار.', 'Edit public site copy. Each group saves independently and is live immediately.')} />
      <div className="space-y-6">
        <HeroGroup />
        <AboutGroup />
        <FoundingGroup />
        <TimelineGroup />
        <FaqGroup />
        <SupportGroup />
        <LegalGroup />
      </div>
    </>
  );
}
