import { useState } from 'react';
import { LineChart, Pencil, Plus, Trash2 } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { PerformanceRecord } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/Status';
import { must, useAdminAction, useQuery } from '../shared/hooks';
import { MiniChart, PageHeader } from '../shared/ui';
import { ConfirmAction } from '../shared/ConfirmAction';
import PerformanceEditor from './PerformanceEditor';

function Flag({ on, label, tone }: { on: boolean; label: string; tone: string }) {
  if (!on) return null;
  return <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tone}`}>{label}</span>;
}

export default function PerformanceTab() {
  const { t } = useLang();
  const { run } = useAdminAction();
  const [editing, setEditing] = useState<PerformanceRecord | null>(null);
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState<PerformanceRecord | null>(null);

  const query = useQuery(async () => must(await supabase.from('performance_records').select('*').order('sort_order').order('created_at')) as PerformanceRecord[], []);

  const edit = (record: PerformanceRecord | null) => {
    setEditing(record);
    setOpen(true);
  };

  const remove = async () => {
    if (!removing) return false;
    const ok = await run(() => supabase.from('performance_records').delete().eq('id', removing.id), t('تم حذف السجل.', 'Record deleted.'));
    if (ok) void query.reload();
    return ok;
  };

  return (
    <>
      <PageHeader eyebrow={t('المحتوى العام', 'Public content')} title={t('سجلات الأداء', 'Performance records')}
        description={t('بطاقات عرض الأداء في الموقع. ميّز بوضوح بين النتائج الموثقة والأمثلة التوضيحية.', 'Performance showcase cards on the site. Clearly separate verified results from demonstration examples.')}
        actions={<Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => edit(null)}>{t('سجل جديد', 'New record')}</Button>} />

      {query.loading ? <Spinner /> : query.error ? (
        <ErrorState message={t('تعذر تحميل السجلات.', 'Could not load records.')} onRetry={query.reload} />
      ) : !query.data?.length ? (
        <EmptyState icon={<LineChart className="h-6 w-6" />} title={t('لا توجد سجلات', 'No records yet')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map((record) => (
            <article key={record.id} className={`glass rounded-2xl p-5 ${record.is_published ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-snow">{record.country_flag} {record.display_name}</p>
                  <p className="truncate text-xs text-silver-500">{[record.plan_name, record.period_label].filter(Boolean).join(' · ')}</p>
                </div>
                {record.return_pct !== null && (
                  <span className={`font-display text-lg ${record.return_pct >= 0 ? 'text-success-300' : 'text-danger-300'}`} dir="ltr">
                    {record.return_pct > 0 ? '+' : ''}{record.return_pct}%
                  </span>
                )}
              </div>
              <MiniChart series={(record.series ?? []).map(Number)} className="mt-3 h-14 w-full" />
              <div className="mt-4 flex items-center justify-between gap-2 border-t hairline pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <Flag on={record.is_verified} label={t('موثّق', 'Verified')} tone="border-success-500/30 bg-success-900/40 text-success-300" />
                  <Flag on={record.is_demo} label={t('توضيحي', 'Demo')} tone="border-warning-500/30 bg-warning-900/40 text-warning-300" />
                  <Flag on={record.is_published} label={t('منشور', 'Published')} tone="border-indigo-400/30 bg-indigo-900/40 text-indigo-200" />
                  <Flag on={!record.is_published} label={t('مسودة', 'Draft')} tone="border-white/10 bg-white/5 text-silver-400" />
                </div>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => edit(record)} className="rounded-full p-2 text-silver-400 hover:bg-white/5 hover:text-snow" aria-label={t('تعديل', 'Edit')}><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setRemoving(record)} className="rounded-full p-2 text-silver-400 hover:bg-danger-900/40 hover:text-danger-300" aria-label={t('حذف', 'Delete')}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <PerformanceEditor open={open} record={editing} onClose={() => setOpen(false)} onSaved={query.reload} />
      <ConfirmAction open={!!removing} onClose={() => setRemoving(null)} title={t('حذف السجل', 'Delete record')}
        body={t(`سيُحذف سجل "${removing?.display_name ?? ''}" نهائياً.`, `"${removing?.display_name ?? ''}" will be permanently deleted.`)}
        confirmLabel={t('حذف', 'Delete')} variant="danger" note="none" onConfirm={remove} />
    </>
  );
}
