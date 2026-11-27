import { useMemo, useState } from 'react';
import { ArrowUpFromLine } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { formatDate, formatMoney, statusMeta } from '@/lib/format';
import type { AdminAction, WithdrawalRequest, WithdrawalStatus } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Spinner, StatusBadge } from '@/components/ui/Status';
import { must, useAdminAction, useQuery } from '../shared/hooks';
import { actionLabels, fetchProfiles, memberName, type ProfileLite } from '../shared/data';
import { DataList, DetailGrid, FilterChips, JsonCompact, Notice, PageHeader, type Column } from '../shared/ui';
import { ConfirmAction } from '../shared/ConfirmAction';

const transitions: Record<WithdrawalStatus, WithdrawalStatus[]> = {
  pending: ['under_review', 'approved', 'rejected'],
  under_review: ['approved', 'rejected'],
  approved: ['processing', 'rejected'],
  processing: ['completed', 'rejected'],
  completed: [],
  rejected: [],
};

const openStatuses: WithdrawalStatus[] = ['pending', 'under_review', 'approved', 'processing'];

function Trail({ id }: { id: string }) {
  const { t, lang } = useLang();
  const trail = useQuery(async () => must(await supabase.from('admin_actions').select('*').eq('target_id', id).order('created_at', { ascending: true })) as AdminAction[], [id]);
  if (trail.loading) return <Spinner />;
  if (trail.error) return <ErrorState message={t('تعذر تحميل السجل.', 'Could not load the trail.')} onRetry={trail.reload} />;
  if (!trail.data?.length) return <p className="text-xs text-silver-500">{t('لا توجد إجراءات بعد.', 'No actions yet.')}</p>;
  return (
    <ol className="relative space-y-3 border-s hairline ps-5">
      {trail.data.map((row) => {
        const label = actionLabels[row.action];
        return (
          <li key={row.id} className="relative">
            <span className="absolute -start-[25px] top-1.5 h-2 w-2 rounded-full bg-burgundy-400 ring-4 ring-ink" />
            <p className="text-sm text-snow">{label ? t(label[0], label[1]) : row.action} <span className="ms-2 text-[10px] uppercase tracking-wider text-silver-500">{row.actor_label}</span></p>
            <p className="text-[11px] text-silver-500">{formatDate(row.created_at, lang, true)}</p>
            <div className="mt-1"><JsonCompact value={row.details} /></div>
          </li>
        );
      })}
    </ol>
  );
}

export default function WithdrawalsTab() {
  const { t, lang } = useLang();
  const { run } = useAdminAction();
  const [status, setStatus] = useState('open');
  const [selected, setSelected] = useState<string | null>(null);
  const [next, setNext] = useState<WithdrawalStatus | null>(null);

  const query = useQuery(async () => {
    let builder = supabase.from('withdrawal_requests').select('*').order('created_at', { ascending: false }).limit(300);
    if (status === 'open') builder = builder.in('status', openStatuses);
    else if (status !== 'all') builder = builder.eq('status', status);
    const rows = must(await builder) as WithdrawalRequest[];
    return { rows, people: await fetchProfiles(rows.map((row) => row.user_id)) };
  }, [status]);

  const rows = query.data?.rows ?? [];
  const people: Record<string, ProfileLite> = query.data?.people ?? {};
  const item = useMemo(() => rows.find((row) => row.id === selected) ?? null, [rows, selected]);
  const total = item ? Number(item.amount) + Number(item.fee) : 0;

  const columns: Column<WithdrawalRequest>[] = [
    { key: 'ref', header: t('المرجع', 'Reference'), cell: (row) => <span dir="ltr" className="font-mono text-xs text-snow">{row.reference}</span> },
    { key: 'member', header: t('العضو', 'Member'), cell: (row) => memberName(people[row.user_id]) },
    { key: 'amount', header: t('المبلغ', 'Amount'), cell: (row) => <span className="font-display text-snow">{formatMoney(row.amount, lang, row.currency)}</span> },
    { key: 'method', header: t('الطريقة', 'Method'), cell: (row) => row.method },
    { key: 'status', header: t('الحالة', 'Status'), cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'date', header: t('التاريخ', 'Date'), cell: (row) => <span className="text-xs text-silver-400">{formatDate(row.created_at, lang, true)}</span> },
  ];

  const label = (s: WithdrawalStatus) => {
    const map: Partial<Record<WithdrawalStatus, [string, string]>> = {
      under_review: ['بدء المراجعة', 'Start review'],
      approved: ['اعتماد', 'Approve'],
      processing: ['بدء التنفيذ', 'Mark processing'],
      completed: ['تأكيد الإكمال', 'Mark completed'],
      rejected: ['رفض', 'Reject'],
    };
    const pair = map[s] ?? [statusMeta[s]?.ar ?? s, statusMeta[s]?.en ?? s];
    return t(pair[0], pair[1]);
  };

  const bodyFor = (s: WithdrawalStatus) => {
    if (!item) return '';
    if (s === 'completed') return t(`سيُخصم ${formatMoney(total, 'ar', item.currency)} (المبلغ + الرسوم) من رصيد العضو ويُغلق الطلب نهائياً.`, `${formatMoney(total, 'en', item.currency)} (amount + fee) will be debited from the member and the request closed permanently.`);
    if (s === 'rejected') return t('سيُغلق الطلب دون خصم أي مبلغ. اذكر السبب للعضو.', 'The request will be closed without any debit. Tell the member why.');
    return t('سيتم تحديث حالة الطلب وإشعار العضو.', 'The request status will be updated and the member notified.');
  };

  const decide = async (note: string) => {
    if (!item || !next) return false;
    const ok = await run(() => supabase.rpc('admin_update_withdrawal', { p_id: item.id, p_status: next, p_note: note || null }), t('تم تحديث طلب السحب.', 'Withdrawal updated.'));
    if (ok) void query.reload();
    return ok;
  };

  const chips = [
    { value: 'open', label: t('مفتوحة', 'Open') },
    ...(['pending', 'under_review', 'approved', 'processing', 'completed', 'rejected'] as WithdrawalStatus[]).map((s) => ({ value: s, label: t(statusMeta[s].ar, statusMeta[s].en) })),
    { value: 'all', label: t('الكل', 'All') },
  ];

  return (
    <>
      <PageHeader eyebrow={t('العمليات المالية', 'Finance')} title={t('السحوبات', 'Withdrawals')}
        description={t('يمر كل طلب بمراحل واضحة. لا يُخصم الرصيد إلا عند تأكيد إتمام التحويل فعلياً.', 'Each request moves through clear stages. The balance is debited only when you confirm the transfer was actually made.')} />
      <div className="mb-5"><FilterChips options={chips} value={status} onChange={setStatus} /></div>

      {query.loading ? <Spinner /> : query.error ? (
        <ErrorState message={t('تعذر تحميل السحوبات.', 'Could not load withdrawals.')} onRetry={query.reload} />
      ) : !rows.length ? (
        <EmptyState icon={<ArrowUpFromLine className="h-6 w-6" />} title={t('لا توجد طلبات سحب هنا', 'No withdrawals here')} />
      ) : (
        <DataList rows={rows} columns={columns} rowKey={(row) => row.id} onRowClick={(row) => setSelected(row.id)} />
      )}

      <Modal open={!!item} onClose={() => setSelected(null)} title={item ? `${t('سحب', 'Withdrawal')} ${item.reference}` : ''} wide>
        {item && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge status={item.status} />
              <div className="flex flex-wrap gap-2">
                {transitions[item.status].map((s) => (
                  <Button key={s} size="sm" variant={s === 'rejected' ? 'danger' : s === 'completed' || s === 'approved' ? 'success' : 'secondary'} onClick={() => setNext(s)}>
                    {label(s)}
                  </Button>
                ))}
              </div>
            </div>
            {Number(people[item.user_id]?.balance_sar ?? 0) < total && openStatuses.includes(item.status) && (
              <Notice tone="danger">{t('رصيد العضو الحالي أقل من المبلغ مع الرسوم؛ لن يمكن إكمال الطلب.', 'The member’s current balance is below amount plus fee; completion will fail.')}</Notice>
            )}
            <DetailGrid items={[
              [t('العضو', 'Member'), memberName(people[item.user_id])],
              [t('رصيد العضو الحالي', 'Current member balance'), formatMoney(people[item.user_id]?.balance_sar, lang)],
              [t('المبلغ', 'Amount'), <span className="font-display">{formatMoney(item.amount, lang, item.currency)}</span>],
              [t('الرسوم', 'Fee'), formatMoney(item.fee, lang, item.currency)],
              [t('الإجمالي المخصوم', 'Total debit'), <span className="font-display">{formatMoney(total, lang, item.currency)}</span>],
              [t('الطريقة', 'Method'), item.method],
              [t('الوجهة', 'Destination'), <span dir="ltr" className="whitespace-pre-wrap font-mono text-xs">{item.destination}</span>],
              [t('ملاحظات العضو', 'Member notes'), item.notes],
              [t('تاريخ الطلب', 'Submitted'), formatDate(item.created_at, lang, true)],
              [t('روجع عبر', 'Reviewed via'), item.reviewed_via],
              [t('آخر تحديث', 'Last reviewed'), formatDate(item.reviewed_at, lang, true)],
              [t('اكتمل في', 'Completed at'), formatDate(item.completed_at, lang, true)],
              [t('ملاحظة الإدارة', 'Admin note'), item.admin_note],
            ]} />
            <div>
              <h3 className="mb-3 text-sm font-semibold text-snow">{t('سجل التدقيق', 'Audit trail')}</h3>
              <Trail id={item.id} key={`${item.id}-${item.status}`} />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmAction open={!!next} onClose={() => setNext(null)} title={next ? label(next) : ''} body={next ? bodyFor(next) : ''}
        confirmLabel={next ? label(next) : ''} variant={next === 'rejected' ? 'danger' : next === 'completed' ? 'success' : 'primary'}
        note={next === 'rejected' ? 'required' : 'optional'}
        checkboxLabel={next === 'completed' ? t('أؤكد أن التحويل تم فعلياً', 'I confirm the transfer was actually made') : undefined}
        onConfirm={decide} />
    </>
  );
}
