import { useEffect, useMemo, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { PerformanceRecord } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useAdminAction } from '../shared/hooks';
import { BilingualField, TextField, parseNullableNumber } from '../shared/fields';
import { MiniChart, Notice, Toggle } from '../shared/ui';

type Draft = {
  display_name: string; country: string; country_flag: string; plan_name: string; membership_duration: string; period_label: string;
  return_pct: string; series: string; summary_ar: string; summary_en: string; is_verified: boolean; is_demo: boolean; is_published: boolean; sort_order: string;
};

const empty: Draft = {
  display_name: '', country: '', country_flag: '', plan_name: '', membership_duration: '', period_label: '', return_pct: '', series: '',
  summary_ar: '', summary_en: '', is_verified: false, is_demo: true, is_published: false, sort_order: '0',
};

function parseSeries(value: string) {
  const parts = value.split(/[,،\s]+/).map((part) => part.trim()).filter(Boolean);
  const numbers = parts.map(Number);
  return { numbers: numbers.filter(Number.isFinite), invalid: numbers.some((n) => !Number.isFinite(n)) };
}

export default function PerformanceEditor({ open, record, onClose, onSaved }: { open: boolean; record: PerformanceRecord | null; onClose: () => void; onSaved: () => void }) {
  const { t } = useLang();
  const { run, pending } = useAdminAction();
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setDraft(record ? {
      ...record,
      return_pct: record.return_pct === null ? '' : String(record.return_pct),
      series: (record.series ?? []).join(', '),
      sort_order: String(record.sort_order),
    } : empty);
  }, [open, record]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const series = useMemo(() => parseSeries(draft.series), [draft.series]);
  const conflict = draft.is_verified && draft.is_demo;

  const save = async () => {
    const next: Record<string, string> = {};
    if (!draft.display_name.trim()) next.display_name = t('مطلوب.', 'Required.');
    const pct = parseNullableNumber(draft.return_pct);
    if (pct === 'invalid') next.return_pct = t('رقم غير صالح.', 'Invalid number.');
    if (series.invalid) next.series = t('أرقام مفصولة بفواصل فقط.', 'Comma-separated numbers only.');
    if (series.numbers.length > 120) next.series = t('120 نقطة كحد أقصى.', '120 points maximum.');
    const sort = Number(draft.sort_order);
    if (!Number.isInteger(sort)) next.sort = t('رقم صحيح.', 'Whole number.');
    if (conflict) next.flags = t('لا يمكن أن يكون السجل موثقاً وتوضيحياً معاً.', 'A record cannot be both verified and demo.');
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = {
      display_name: draft.display_name.trim(), country: draft.country.trim(), country_flag: draft.country_flag.trim(), plan_name: draft.plan_name.trim(),
      membership_duration: draft.membership_duration.trim(), period_label: draft.period_label.trim(), return_pct: pct as number | null, series: series.numbers,
      summary_ar: draft.summary_ar.trim(), summary_en: draft.summary_en.trim(), is_verified: draft.is_verified, is_demo: draft.is_demo, is_published: draft.is_published, sort_order: sort,
    };
    const ok = await run(
      () => (record ? supabase.from('performance_records').update(payload).eq('id', record.id) : supabase.from('performance_records').insert(payload)),
      t('تم حفظ السجل.', 'Record saved.'),
    );
    if (ok) {
      onSaved();
      onClose();
    }
  };

  const pctValue = parseNullableNumber(draft.return_pct);

  return (
    <Modal open={open} onClose={pending ? () => undefined : onClose} title={record ? t('تعديل سجل الأداء', 'Edit performance record') : t('سجل أداء جديد', 'New performance record')} wide>
      <div className="space-y-5">
        <div className="glass rounded-2xl p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-snow">{draft.country_flag} {draft.display_name || t('اسم العرض', 'Display name')}</p>
              <p className="text-xs text-silver-500">{[draft.plan_name, draft.period_label].filter(Boolean).join(' · ') || '—'}</p>
            </div>
            {typeof pctValue === 'number' && (
              <span className={`font-display text-xl ${pctValue >= 0 ? 'text-success-300' : 'text-danger-300'}`} dir="ltr">{pctValue > 0 ? '+' : ''}{pctValue}%</span>
            )}
          </div>
          <MiniChart series={series.numbers} className="mt-3 h-20 w-full" />
          <p className="mt-2 text-[10px] uppercase tracking-widest text-silver-600">{t('معاينة مباشرة', 'Live preview')}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label={t('اسم العرض', 'Display name')} value={draft.display_name} onChange={(v) => set('display_name', v)} error={errors.display_name} />
          <TextField label={t('الدولة', 'Country')} value={draft.country} onChange={(v) => set('country', v)} />
          <TextField label={t('العلم', 'Flag')} value={draft.country_flag} onChange={(v) => set('country_flag', v)} placeholder="🇸🇦" />
          <TextField label={t('الباقة', 'Plan name')} value={draft.plan_name} onChange={(v) => set('plan_name', v)} />
          <TextField label={t('مدة العضوية', 'Membership duration')} value={draft.membership_duration} onChange={(v) => set('membership_duration', v)} />
          <TextField label={t('الفترة', 'Period label')} value={draft.period_label} onChange={(v) => set('period_label', v)} />
          <TextField label={t('العائد %', 'Return %')} value={draft.return_pct} onChange={(v) => set('return_pct', v)} inputMode="decimal" dir="ltr" error={errors.return_pct} hint={t('اختياري.', 'Optional.')} />
          <TextField label={t('ترتيب العرض', 'Sort order')} value={draft.sort_order} onChange={(v) => set('sort_order', v)} inputMode="numeric" dir="ltr" error={errors.sort} />
        </div>
        <TextField label={t('السلسلة (أرقام مفصولة بفواصل)', 'Series (comma-separated numbers)')} value={draft.series} onChange={(v) => set('series', v)} dir="ltr"
          placeholder="100, 102.5, 101, 106" error={errors.series} />
        <BilingualField label={t('الملخص', 'Summary')} ar={draft.summary_ar} en={draft.summary_en} rows={2} onChange={(v) => setDraft((c) => ({ ...c, summary_ar: v.ar, summary_en: v.en }))} />

        <div className="grid gap-4 sm:grid-cols-3">
          <Toggle checked={draft.is_verified} onChange={(v) => set('is_verified', v)} label={t('موثّق', 'Verified')} hint={t('فقط للنتائج المثبتة فعلياً بمستندات.', 'Only for results genuinely proven by records.')} />
          <Toggle checked={draft.is_demo} onChange={(v) => set('is_demo', v)} label={t('توضيحي', 'Demo')} hint={t('يُعرض مع وسم "مثال توضيحي".', 'Shown with a "demonstration" label.')} />
          <Toggle checked={draft.is_published} onChange={(v) => set('is_published', v)} label={t('منشور', 'Published')} hint={t('يظهر للزوار.', 'Visible to visitors.')} />
        </div>
        {conflict ? (
          <Notice tone="danger">{t('لا يمكن أن يكون السجل موثقاً وتوضيحياً في الوقت نفسه. اختر أحدهما.', 'A record cannot be verified and demo at the same time. Choose one.')}</Notice>
        ) : draft.is_verified ? (
          <Notice>{t('تأكد أن هذه النتيجة حقيقية وموثقة. عرض نتائج غير موثقة كحقائق يضلل الزوار وقد يعرّضك لمساءلة نظامية. الأداء السابق لا يضمن نتائج مستقبلية.', 'Make sure this result is real and documented. Showing unverified results as fact misleads visitors and may carry regulatory risk. Past performance does not guarantee future results.')}</Notice>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t hairline pt-5 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={pending}>{t('إلغاء', 'Cancel')}</Button>
          <Button onClick={save} loading={pending} disabled={conflict}>{t('حفظ', 'Save')}</Button>
        </div>
      </div>
    </Modal>
  );
}
