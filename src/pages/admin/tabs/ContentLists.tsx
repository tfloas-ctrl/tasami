import { useState } from 'react';
import { useLang } from '@/lib/i18n';
import type { FaqItem, TimelineItem } from '@/lib/types';
import { BilingualField, TextField } from '../shared/fields';
import { FilterChips } from '../shared/ui';
import { ListEditor } from '../shared/ListEditor';
import { SettingsGroup, useSettingDraft, useSettingsSaver } from '../shared/settingsDraft';

export function TimelineGroup() {
  const { t, lang } = useLang();
  const timeline = useSettingDraft('timeline');
  const { commit, pending } = useSettingsSaver();
  const items = (timeline.draft ?? []) as TimelineItem[];
  const invalid = items.some((item) => !item.year.trim() || !item.title_ar.trim() || !item.title_en.trim());
  return (
    <SettingsGroup title={t('المسيرة الزمنية', 'Timeline')} description={t('محطات قصة التسامي بالترتيب المعروض.', 'Milestones of the TASAMI story, in display order.')}
      dirty={timeline.dirty} pending={pending} error={invalid ? t('السنة والعنوان مطلوبان لكل محطة.', 'Year and title are required for each milestone.') : null}
      onSave={() => commit([['timeline', items]])}>
      <ListEditor<TimelineItem>
        items={items}
        onChange={(next) => timeline.setDraft(next)}
        create={() => ({ year: '', title_ar: '', title_en: '', body_ar: '', body_en: '' })}
        summary={(item) => [item.year, lang === 'ar' ? item.title_ar : item.title_en].filter(Boolean).join(' — ')}
        addLabel={t('إضافة محطة', 'Add milestone')}
        render={(item, update) => (
          <>
            <div className="sm:max-w-[10rem]"><TextField label={t('السنة', 'Year')} value={item.year} onChange={(v) => update({ year: v })} dir="ltr" /></div>
            <BilingualField label={t('العنوان', 'Title')} ar={item.title_ar} en={item.title_en} onChange={(v) => update({ title_ar: v.ar, title_en: v.en })} />
            <BilingualField label={t('الوصف', 'Body')} ar={item.body_ar} en={item.body_en} rows={2} onChange={(v) => update({ body_ar: v.ar, body_en: v.en })} />
          </>
        )}
      />
    </SettingsGroup>
  );
}

export function FaqGroup() {
  const { t, lang } = useLang();
  const faqs = useSettingDraft('faqs');
  const { commit, pending } = useSettingsSaver();
  const items = (faqs.draft ?? []) as FaqItem[];
  const invalid = items.some((item) => !item.q_ar.trim() || !item.q_en.trim() || !item.a_ar.trim() || !item.a_en.trim());
  return (
    <SettingsGroup title={t('الأسئلة الشائعة', 'FAQs')} dirty={faqs.dirty} pending={pending}
      error={invalid ? t('السؤال والجواب مطلوبان باللغتين.', 'Question and answer are required in both languages.') : null}
      onSave={() => commit([['faqs', items]])}>
      <ListEditor<FaqItem>
        items={items}
        onChange={(next) => faqs.setDraft(next)}
        create={() => ({ q_ar: '', q_en: '', a_ar: '', a_en: '' })}
        summary={(item) => (lang === 'ar' ? item.q_ar : item.q_en)}
        addLabel={t('إضافة سؤال', 'Add question')}
        render={(item, update) => (
          <>
            <BilingualField label={t('السؤال', 'Question')} ar={item.q_ar} en={item.q_en} onChange={(v) => update({ q_ar: v.ar, q_en: v.en })} />
            <BilingualField label={t('الجواب', 'Answer')} ar={item.a_ar} en={item.a_en} rows={3} onChange={(v) => update({ a_ar: v.ar, a_en: v.en })} />
          </>
        )}
      />
    </SettingsGroup>
  );
}

const docs: Array<{ key: string; ar: string; en: string }> = [
  { key: 'terms', ar: 'الشروط والأحكام', en: 'Terms' },
  { key: 'privacy', ar: 'سياسة الخصوصية', en: 'Privacy' },
  { key: 'risk', ar: 'إفصاح المخاطر', en: 'Risk disclosure' },
  { key: 'subscription', ar: 'سياسة الاشتراك', en: 'Subscription policy' },
  { key: 'payments', ar: 'سياسة المدفوعات', en: 'Payments policy' },
];

export function LegalGroup() {
  const { t } = useLang();
  const legal = useSettingDraft('legal');
  const { commit, pending } = useSettingsSaver();
  const [doc, setDoc] = useState('terms');
  const value = (legal.draft ?? {}) as Record<string, string>;
  return (
    <SettingsGroup title={t('النصوص القانونية', 'Legal texts')}
      description={t('تظهر في صفحات /legal. اترك الحقل فارغاً لعرض النص الافتراضي. يُنصح بمراجعتها من مستشار قانوني.', 'Shown on /legal pages. Leave empty to show the default text. Legal review is recommended.')}
      dirty={legal.dirty} pending={pending} onSave={() => commit([['legal', value]])}>
      <FilterChips options={docs.map((d) => ({ value: d.key, label: t(d.ar, d.en) }))} value={doc} onChange={setDoc} />
      <BilingualField label={t(docs.find((d) => d.key === doc)?.ar ?? '', docs.find((d) => d.key === doc)?.en ?? '')}
        ar={value[`${doc}_ar`] ?? ''} en={value[`${doc}_en`] ?? ''} rows={12}
        onChange={(v) => legal.setDraft({ ...value, [`${doc}_ar`]: v.ar, [`${doc}_en`]: v.en })} />
    </SettingsGroup>
  );
}
