import { useEffect, useState } from 'react';
import { BadgeCheck, CheckCircle2, ExternalLink, FileImage, FileText, XCircle } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { formatDate, formatMoney } from '@/lib/format';
import type { Plan, SubscriptionRequest } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Spinner, StatusBadge } from '@/components/ui/Status';
import { must, useAdminAction, useQuery } from '../shared/hooks';
import { fetchProfiles, memberName, type ProfileLite } from '../shared/data';
import { DataList, FilterChips, Notice, PageHeader, type Column } from '../shared/ui';
import { ConfirmAction } from '../shared/ConfirmAction';

const METHOD_LABEL: Record<string, { ar: string; en: string }> = {
  usdt: { ar: 'USDT (عملة رقمية)', en: 'USDT (crypto)' },
  sawa: { ar: 'سوا', en: 'Sawa' },
};

function ReceiptLink({ path }: { path: string | null }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setFailed(false);
    if (!path) return undefined;
    supabase.storage.from('deposit-proofs').createSignedUrl(path, 300).then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) setFailed(true);
      else setUrl(data.signedUrl);
    });
    return () => {
      alive = false;
    };
  }, [path]);

  if (!path) return <span className="text-xs text-silver-500">—</span>;
  if (failed) return <span className="text-xs text-danger-300">{t('تعذر فتح الإيصال', 'Receipt unavailable')}</span>;
  if (!url) return <span className="text-xs text-silver-500">…</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-snow">
      {/\.pdf$/i.test(path) ? <FileText className="h-3.5 w-3.5" /> : <FileImage className="h-3.5 w-3.5" />}
      {t('عرض الإيصال', 'View receipt')} <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export default function SubscriptionsTab() {
  const { t, lang } = useLang();
  const { run } = useAdminAction();
  const [status, setStatus] = useState('pending');
  const [target, setTarget] = useState<{ row: SubscriptionRequest; decision: 'approve' | 'reject' } | null>(null);
  const [charge, setCharge] = useState(false);

  const query = useQuery(async () => {
    let builder = supabase.from('subscription_requests').select('*').order('created_at', { ascending: false }).limit(300);
    if (status !== 'all') builder = builder.eq('status', status);
    const rows = must(await builder) as SubscriptionRequest[];
    const [people, plans] = await Promise.all([fetchProfiles(rows.map((row) => row.user_id)), supabase.from('plans').select('*')]);
    return { rows, people, plans: must(plans) as Plan[] };
  }, [status]);

  const rows = query.data?.rows ?? [];
  const people: Record<string, ProfileLite> = query.data?.people ?? {};
  const planOf = (id: string) => query.data?.plans.find((plan) => plan.id === id);

  const open = (row: SubscriptionRequest, decision: 'approve' | 'reject') => {
    setCharge(false);
    setTarget({ row, decision });
  };

  const columns: Column<SubscriptionRequest>[] = [
    { key: 'member', header: t('العضو', 'Member'), cell: (row) => <div><p className="text-snow">{memberName(people[row.user_id])}</p><p dir="ltr" className="text-xs text-silver-500">{people[row.user_id]?.email}</p></div> },
    {
      key: 'plan', header: t('الباقة', 'Plan'),
      cell: (row) => {
        const plan = planOf(row.plan_id);
        return plan ? <span>{t(plan.name_ar, plan.name_en)} <span className="text-xs text-silver-500">· {plan.duration_days} {t('يوم', 'days')}</span></span> : '—';
      },
    },
    {
      key: 'price', header: t('السعر', 'Price'),
      cell: (row) => {
        const plan = planOf(row.plan_id);
        return plan?.price !== null && plan?.price !== undefined ? formatMoney(plan.price, lang, plan.currency) : <span className="text-xs text-silver-500">{t('غير معلن', 'Not announced')}</span>;
      },
    },
    { key: 'balance', header: t('رصيد العضو', 'Member balance'), cell: (row) => formatMoney(people[row.user_id]?.balance_sar, lang) },
    { key: 'payment', header: t('الدفع', 'Payment'), cell: (row) => {
      const method = row.payment_method ? METHOD_LABEL[row.payment_method] : null;
      return (
        <div className="space-y-1">
          <span className="text-xs text-silver-200">{method ? t(method.ar, method.en) : '—'}</span>
          {row.payment_reference && <p dir="ltr" className="max-w-[16ch] truncate font-mono text-[11px] text-silver-500" title={row.payment_reference}>{row.payment_reference}</p>}
        </div>
      );
    } },
    { key: 'receipt', header: t('الإيصال', 'Receipt'), cell: (row) => <ReceiptLink path={row.receipt_path} /> },
    { key: 'status', header: t('الحالة', 'Status'), cell: (row) => <div className="flex flex-col items-end gap-1 md:items-start"><StatusBadge status={row.status} />{row.charged_amount ? <span className="text-[11px] text-silver-500">{t('خُصم', 'Charged')} {formatMoney(row.charged_amount, lang)}</span> : null}</div> },
    { key: 'date', header: t('التاريخ', 'Date'), cell: (row) => <span className="text-xs text-silver-400">{formatDate(row.created_at, lang, true)}</span> },
    {
      key: 'actions', header: t('الإجراء', 'Action'),
      cell: (row) => row.status === 'pending' ? (
        <div className="flex justify-end gap-2 md:justify-start">
          <Button size="sm" variant="success" icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => open(row, 'approve')}>{t('اعتماد', 'Approve')}</Button>
          <Button size="sm" variant="danger" icon={<XCircle className="h-4 w-4" />} onClick={() => open(row, 'reject')}>{t('رفض', 'Reject')}</Button>
        </div>
      ) : <span className="text-xs text-silver-500">{formatDate(row.reviewed_at, lang, true)}</span>,
    },
  ];

  const plan = target ? planOf(target.row.plan_id) : undefined;
  const hasPrice = plan?.price !== null && plan?.price !== undefined && Number(plan.price) > 0;
  const balance = target ? Number(people[target.row.user_id]?.balance_sar ?? 0) : 0;

  const decide = async (note: string) => {
    if (!target) return false;
    const ok = await run(
      () => supabase.rpc('admin_review_subscription', { p_id: target.row.id, p_decision: target.decision, p_charge_wallet: target.decision === 'approve' && hasPrice && charge, p_note: note || null }),
      target.decision === 'approve' ? t('تم تفعيل الاشتراك.', 'Subscription activated.') : t('تم رفض الطلب.', 'Request rejected.'),
    );
    if (ok) void query.reload();
    return ok;
  };

  const chips = [
    { value: 'pending', label: t('معلقة', 'Pending') },
    { value: 'approved', label: t('معتمدة', 'Approved') },
    { value: 'rejected', label: t('مرفوضة', 'Rejected') },
    { value: 'all', label: t('الكل', 'All') },
  ];

  return (
    <>
      <PageHeader eyebrow={t('العضويات', 'Memberships')} title={t('طلبات الاشتراك', 'Subscription requests')}
        description={t('اعتمد طلب الانضمام إلى الباقة. يبدأ احتساب المدة من لحظة الاعتماد.', 'Approve requests to join a plan. The duration starts at the moment of approval.')} />
      <div className="mb-5"><FilterChips options={chips} value={status} onChange={setStatus} /></div>

      {query.loading ? <Spinner /> : query.error ? (
        <ErrorState message={t('تعذر تحميل الطلبات.', 'Could not load requests.')} onRetry={query.reload} />
      ) : !rows.length ? (
        <EmptyState icon={<BadgeCheck className="h-6 w-6" />} title={t('لا توجد طلبات', 'No requests')} />
      ) : (
        <DataList rows={rows} columns={columns} rowKey={(row) => row.id} />
      )}

      <ConfirmAction open={!!target} onClose={() => setTarget(null)}
        title={target?.decision === 'approve' ? t('اعتماد الاشتراك', 'Approve subscription') : t('رفض الاشتراك', 'Reject subscription')}
        body={target && plan ? `${memberName(people[target.row.user_id])} — ${t(plan.name_ar, plan.name_en)}` : ''}
        confirmLabel={target?.decision === 'approve' ? t('اعتماد', 'Approve') : t('رفض', 'Reject')}
        variant={target?.decision === 'approve' ? 'success' : 'danger'} note={target?.decision === 'reject' ? 'required' : 'optional'}
        onConfirm={decide}>
        {target?.row.payment_reference && (
          <div className="mb-4 rounded-xl border hairline bg-white/[0.02] px-4 py-3 text-sm">
            <p className="text-xs text-silver-400">{t('مرجع الدفع المُقدّم', 'Submitted payment reference')}</p>
            <p dir="ltr" className="mt-1 break-all font-mono text-xs text-snow">{target.row.payment_reference}</p>
          </div>
        )}
        {target?.decision === 'approve' && (hasPrice && plan ? (
          <div className="space-y-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border hairline bg-white/[0.02] p-3.5 text-sm text-snow">
              <input type="checkbox" checked={charge} onChange={(event) => setCharge(event.target.checked)} className="mt-0.5 h-4 w-4 accent-burgundy-500" />
              <span>
                {t('خصم السعر من المحفظة', 'Charge the price to the wallet')}
                <span className="mt-0.5 block text-xs text-silver-400">{formatMoney(plan.price, lang, plan.currency)} · {t('الرصيد الحالي', 'current balance')} {formatMoney(balance, lang)}</span>
              </span>
            </label>
            {charge && balance < Number(plan.price) && <Notice tone="danger">{t('رصيد العضو غير كافٍ للخصم.', 'The member’s balance is not enough for this charge.')}</Notice>}
          </div>
        ) : (
          <Notice tone="info">{t('سعر الباقة غير معلن، لذلك لن يُخصم أي مبلغ من المحفظة.', 'The plan price is not announced, so nothing will be charged to the wallet.')}</Notice>
        ))}
      </ConfirmAction>
    </>
  );
}
