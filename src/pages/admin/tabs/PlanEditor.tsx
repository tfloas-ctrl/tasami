import { useEffect, useState } from 'react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { Plan } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useAdminAction } from '../shared/hooks';
import { BilingualField, TextField, parseNullableNumber } from '../shared/fields';
import { Notice, Toggle } from '../shared/ui';

type Draft = {
  slug: string; name_ar: string; name_en: string; description_ar: string; description_en: string; price: string; currency: string;
  duration_days: string; features_ar: string; features_en: string; limits_ar: string; limits_en: string; is_active: boolean; is_featured: boolean; sort_order: string;
};

const empty: Draft = {
  slug: '', name_ar: '', name_en: '', description_ar: '', description_en: '', price: '', currency: 'SAR', duration_days: '30',
  features_ar: '', features_en: '', limits_ar: '', limits_en: '', is_active: true, is_featured: false, sort_order: '0',
};

function toDraft(plan: Plan | null): Draft {
  if (!plan) return empty;
  return {
    ...plan,
    price: plan.price === null ? '' : String(plan.price),
    duration_days: String(plan.duration_days),
    features_ar: (plan.features_ar ?? []).join('\n'),
    features_en: (plan.features_en ?? []).join('\n'),
    sort_order: String(plan.sort_order),
  };
}

const lines = (value: string) => value.split('\n').map((line) => line.trim()).filter(Boolean);

export default function PlanEditor({ open, plan, onClose, onSaved }: { open: boolean; plan: Plan | null; onClose: () => void; onSaved: () => void }) {
  const { t } = useLang();
  const { run, pending } = useAdminAction();
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setDraft(toDraft(plan));
      setErrors({});
    }
  }, [open, plan]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const save = async () => {
    const next: Record<string, string> = {};
    const slug = draft.slug.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) next.slug = t('أحرف لاتينية صغيرة وأرقام وشرطات فقط.', 'Lowercase latin letters, digits and dashes only.');
    if (!draft.name_ar.trim() || !draft.name_en.trim()) next.name = t('الاسم مطلوب باللغتين.', 'Name is required in both languages.');
    const price = parseNullableNumber(draft.price);
    if (price === 'invalid' || (typeof price === 'number' && price < 0)) next.price = t('سعر غير صالح.', 'Invalid price.');
    const duration = Number(draft.duration_days);
    if (!Number.isInteger(duration) || duration < 1 || duration > 3650) next.duration = t('بين 1 و 3650 يوماً.', 'Between 1 and 3650 days.');
    const sort = Number(draft.sort_order);
    if (!Number.isInteger(sort)) next.sort = t('رقم صحيح.', 'Whole number.');
    if (!/^[A-Z]{3}$/.test(draft.currency.trim())) next.currency = t('رمز عملة من 3 أحرف.', '3-letter currency code.');
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = {
      slug, name_ar: draft.name_ar.trim(), name_en: draft.name_en.trim(), description_ar: draft.description_ar.trim(), description_en: draft.description_en.trim(),
      price: price as number | null, currency: draft.currency.trim(), duration_days: duration, features_ar: lines(draft.features_ar), features_en: lines(draft.features_en),
      limits_ar: draft.limits_ar.trim(), limits_en: draft.limits_en.trim(), is_active: draft.is_active, is_featured: draft.is_featured, sort_order: sort,
    };
    const ok = await run(
      () => (plan ? supabase.from('plans').update(payload).eq('id', plan.id) : supabase.from('plans').insert(payload)),
      plan ? t('تم حفظ الباقة.', 'Plan saved.') : t('تمت إضافة الباقة.', 'Plan created.'),
    );
    if (ok) {
      onSaved();
      onClose();
    }
  };

  return (
    <Modal open={open} onClose={pending ? () => undefined : onClose} title={plan ? t('تعديل الباقة', 'Edit plan') : t('باقة جديدة', 'New plan')} wide>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label={t('المعرّف (slug)', 'Slug')} value={draft.slug} onChange={(v) => set('slug', v)} dir="ltr" error={errors.slug} />
          <TextField label={t('ترتيب العرض', 'Sort order')} value={draft.sort_order} onChange={(v) => set('sort_order', v)} inputMode="numeric" dir="ltr" error={errors.sort} />
          <TextField label={t('المدة (أيام)', 'Duration (days)')} value={draft.duration_days} onChange={(v) => set('duration_days', v)} inputMode="numeric" dir="ltr" error={errors.duration} />
        </div>
        <BilingualField label={t('الاسم', 'Name')} ar={draft.name_ar} en={draft.name_en} onChange={(v) => setDraft((c) => ({ ...c, name_ar: v.ar, name_en: v.en }))} maxLength={60} />
        {errors.name && <p className="-mt-3 text-xs text-danger-300">{errors.name}</p>}
        <BilingualField label={t('الوصف', 'Description')} ar={draft.description_ar} en={draft.description_en} rows={2}
          onChange={(v) => setDraft((c) => ({ ...c, description_ar: v.ar, description_en: v.en }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t('السعر', 'Price')} value={draft.price} onChange={(v) => set('price', v)} inputMode="decimal" dir="ltr" error={errors.price}
            hint={t('اتركه فارغاً ليظهر "يُعلن لاحقاً".', 'Leave empty to show "to be announced".')} />
          <TextField label={t('العملة', 'Currency')} value={draft.currency} onChange={(v) => set('currency', v.toUpperCase())} dir="ltr" error={errors.currency} />
        </div>
        <BilingualField label={t('المزايا (ميزة في كل سطر)', 'Features (one per line)')} ar={draft.features_ar} en={draft.features_en} rows={5}
          onChange={(v) => setDraft((c) => ({ ...c, features_ar: v.ar, features_en: v.en }))} />
        <BilingualField label={t('الحدود والشروط', 'Limits & conditions')} ar={draft.limits_ar} en={draft.limits_en} rows={2}
          onChange={(v) => setDraft((c) => ({ ...c, limits_ar: v.ar, limits_en: v.en }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Toggle checked={draft.is_active} onChange={(v) => set('is_active', v)} label={t('مفعّلة', 'Active')} hint={t('الباقات غير المفعلة لا تظهر للزوار ولا يمكن طلبها.', 'Inactive plans are hidden and cannot be requested.')} />
          <Toggle checked={draft.is_featured} onChange={(v) => set('is_featured', v)} label={t('مميزة', 'Featured')} hint={t('تُبرز بصرياً في صفحة الباقات.', 'Visually highlighted on the plans section.')} />
        </div>
        <Notice tone="info">{t('لا تُحذف الباقات للحفاظ على سجل الاشتراكات. أوقف تفعيلها بدلاً من ذلك.', 'Plans are never deleted to preserve subscription history. Deactivate instead.')}</Notice>
        <div className="flex flex-col-reverse gap-2 border-t hairline pt-5 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={pending}>{t('إلغاء', 'Cancel')}</Button>
          <Button onClick={save} loading={pending}>{t('حفظ', 'Save')}</Button>
        </div>
      </div>
    </Modal>
  );
}
