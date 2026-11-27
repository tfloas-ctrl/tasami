import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ScrollText } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { formatDate } from '@/lib/format';
import type { AdminAction } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/Status';
import { must, useQuery } from '../shared/hooks';
import { actionLabels } from '../shared/data';
import { DataList, FilterChips, JsonCompact, PageHeader, type Column } from '../shared/ui';

const PAGE = 50;

const actionGroups: Record<string, string[]> = {
  account: ['account_approve', 'account_reject', 'account_suspend', 'account_reactivate', 'role_admin', 'role_member'],
  deposit: ['deposit_approve', 'deposit_reject', 'deposit_request_info'],
  withdrawal: ['withdrawal_under_review', 'withdrawal_approved', 'withdrawal_processing', 'withdrawal_completed', 'withdrawal_rejected'],
  subscription: ['subscription_approve', 'subscription_reject'],
  broadcast: ['broadcast'],
};

export default function AuditTab() {
  const { t, lang } = useLang();
  const [actor, setActor] = useState('all');
  const [group, setGroup] = useState('all');
  const [action, setAction] = useState('all');
  const [page, setPage] = useState(0);

  useEffect(() => setPage(0), [actor, group, action]);
  useEffect(() => setAction('all'), [group]);

  const query = useQuery(async () => {
    let builder = supabase.from('admin_actions').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (actor !== 'all') builder = builder.eq('actor_label', actor);
    if (action !== 'all') builder = builder.eq('action', action);
    else if (group !== 'all') builder = builder.in('action', actionGroups[group]);
    const result = await builder;
    return { rows: must(result) as AdminAction[], count: result.count ?? 0 };
  }, [actor, group, action, page]);

  const rows = query.data?.rows ?? [];
  const total = query.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const Prev = lang === 'ar' ? ChevronRight : ChevronLeft;
  const Next = lang === 'ar' ? ChevronLeft : ChevronRight;

  const columns: Column<AdminAction>[] = [
    { key: 'date', header: t('الوقت', 'Time'), cell: (row) => <span className="whitespace-nowrap text-xs text-silver-400">{formatDate(row.created_at, lang, true)}</span> },
    {
      key: 'action', header: t('الإجراء', 'Action'),
      cell: (row) => {
        const label = actionLabels[row.action];
        return <span className="font-semibold text-snow">{label ? t(label[0], label[1]) : row.action}</span>;
      },
    },
    {
      key: 'actor', header: t('المنفّذ', 'Actor'),
      cell: (row) => (
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${row.actor_label === 'telegram' ? 'bg-indigo-800/60 text-indigo-200' : 'bg-burgundy-900/60 text-burgundy-200'}`}>{row.actor_label}</span>
      ),
    },
    { key: 'target', header: t('الهدف', 'Target'), cell: (row) => <span className="text-xs text-silver-400" dir="ltr">{row.target_type}{row.target_id ? ` · ${row.target_id.slice(0, 8)}` : ''}</span> },
    { key: 'details', header: t('التفاصيل', 'Details'), cell: (row) => <JsonCompact value={row.details} /> },
  ];

  const groupOptions = [
    { value: 'all', label: t('كل الإجراءات', 'All actions') },
    { value: 'account', label: t('الحسابات', 'Accounts') },
    { value: 'deposit', label: t('الإيداعات', 'Deposits') },
    { value: 'withdrawal', label: t('السحوبات', 'Withdrawals') },
    { value: 'subscription', label: t('الاشتراكات', 'Subscriptions') },
    { value: 'broadcast', label: t('الإعلانات', 'Announcements') },
  ];

  return (
    <>
      <PageHeader eyebrow={t('النظام', 'System')} title={t('سجل التدقيق', 'Audit log')}
        description={t('كل قرار إداري مسجل مع المنفّذ (لوحة الإدارة أو تيليجرام) والوقت والتفاصيل. السجل للقراءة فقط.', 'Every administrative decision is recorded with its actor (admin console or Telegram), time and details. Read-only.')} />

      <div className="mb-5 space-y-3">
        <FilterChips options={[{ value: 'all', label: t('كل المنفذين', 'All actors') }, { value: 'admin', label: t('لوحة الإدارة', 'Admin console') }, { value: 'telegram', label: 'Telegram' }]}
          value={actor} onChange={setActor} />
        <FilterChips options={groupOptions} value={group} onChange={setGroup} />
        {group !== 'all' && actionGroups[group].length > 1 && (
          <select value={action} onChange={(event) => setAction(event.target.value)} className="field max-w-xs">
            <option value="all">{t('كل الأنواع', 'All types')}</option>
            {actionGroups[group].map((key) => (
              <option key={key} value={key}>{actionLabels[key] ? t(actionLabels[key][0], actionLabels[key][1]) : key}</option>
            ))}
          </select>
        )}
      </div>

      {query.loading ? <Spinner /> : query.error ? (
        <ErrorState message={t('تعذر تحميل السجل.', 'Could not load the log.')} onRetry={query.reload} />
      ) : !rows.length ? (
        <EmptyState icon={<ScrollText className="h-6 w-6" />} title={t('لا توجد سجلات مطابقة', 'No matching entries')} />
      ) : (
        <DataList rows={rows} columns={columns} rowKey={(row) => row.id} />
      )}

      <div className="mt-5 flex items-center justify-between gap-3 text-xs text-silver-400">
        <span>{t(`${total} سجل · صفحة ${page + 1} من ${pages}`, `${total} entries · page ${page + 1} of ${pages}`)}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" icon={<Prev className="h-4 w-4" />} disabled={page === 0 || query.loading} onClick={() => setPage((p) => p - 1)}>{t('السابق', 'Previous')}</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= pages || query.loading} onClick={() => setPage((p) => p + 1)}>
            {t('التالي', 'Next')} <Next className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );
}
