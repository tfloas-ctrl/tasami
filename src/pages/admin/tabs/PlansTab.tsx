import { useState } from 'react';
import { Layers, Pencil, Plus, Star } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { formatMoney } from '@/lib/format';
import type { Plan } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/Status';
import { must, useAdminAction, useQuery } from '../shared/hooks';
import { PageHeader, Toggle } from '../shared/ui';
import PlanEditor from './PlanEditor';

export default function PlansTab() {
  const { t, lang } = useLang();
  const { run, pending } = useAdminAction();
  const [editing, setEditing] = useState<Plan | null>(null);
  const [open, setOpen] = useState(false);

  const query = useQuery(async () => must(await supabase.from('plans').select('*').order('sort_order').order('created_at')) as Plan[], []);

  const edit = (plan: Plan | null) => {
    setEditing(plan);
    setOpen(true);
  };

  const toggleActive = async (plan: Plan, value: boolean) => {
    const ok = await run(() => supabase.from('plans').update({ is_active: value }).eq('id', plan.id), value ? t('تم تفعيل الباقة.', 'Plan activated.') : t('تم إيقاف الباقة.', 'Plan deactivated.'));
    if (ok) void query.reload();
  };

  return (
    <>
      <PageHeader eyebrow={t('إدارة العضويات', 'Membership management')} title={t('الباقات', 'Plans')}
        description={t('حدد الباقات المعروضة، ومزاياها، وأسعارها. السعر الفارغ يُعرض كـ"يُعلن لاحقاً".', 'Define the offered plans, their features and prices. An empty price is shown as "to be announced".')}
        actions={<Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => edit(null)}>{t('باقة جديدة', 'New plan')}</Button>} />

      {query.loading ? <Spinner /> : query.error ? (
        <ErrorState message={t('تعذر تحميل الباقات.', 'Could not load plans.')} onRetry={query.reload} />
      ) : !query.data?.length ? (
        <EmptyState icon={<Layers className="h-6 w-6" />} title={t('لا توجد باقات', 'No plans yet')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map((plan) => (
            <article key={plan.id} className={`glass relative flex flex-col rounded-2xl p-5 ${plan.is_featured ? 'gradient-border' : ''} ${plan.is_active ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-[11px] tracking-[0.3em] text-silver-500" dir="ltr">{plan.slug}</p>
                  <h3 className="mt-1 flex items-center gap-2 text-lg font-semibold text-snow">
                    {t(plan.name_ar, plan.name_en)}
                    {plan.is_featured && <Star className="h-4 w-4 fill-burgundy-400 text-burgundy-400" />}
                  </h3>
                </div>
                <button onClick={() => edit(plan)} className="rounded-full p-2 text-silver-400 transition hover:bg-white/5 hover:text-snow" aria-label={t('تعديل', 'Edit')}>
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 line-clamp-2 text-xs text-silver-400">{t(plan.description_ar, plan.description_en)}</p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-2xl font-light text-snow">
                  {plan.price === null ? t('يُعلن لاحقاً', 'TBA') : formatMoney(plan.price, lang, plan.currency)}
                </span>
                <span className="text-xs text-silver-500">/ {plan.duration_days} {t('يوم', 'days')}</span>
              </div>
              <ul className="mt-4 flex-1 space-y-1.5 text-xs text-silver-300">
                {(lang === 'ar' ? plan.features_ar : plan.features_en).slice(0, 4).map((feature) => (
                  <li key={feature} className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-300" />{feature}</li>
                ))}
              </ul>
              <div className="mt-5 flex items-center justify-between border-t hairline pt-4">
                <Toggle checked={plan.is_active} disabled={pending} onChange={(value) => toggleActive(plan, value)} label={plan.is_active ? t('مفعّلة', 'Active') : t('موقوفة', 'Inactive')} />
                <span className="text-[11px] text-silver-500">#{plan.sort_order}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      <PlanEditor open={open} plan={editing} onClose={() => setOpen(false)} onSaved={query.reload} />
    </>
  );
}
