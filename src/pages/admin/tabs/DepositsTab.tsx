import { useEffect, useMemo, useState } from 'react';
import { ArrowDownToLine, CheckCircle2, ExternalLink, FileText, HelpCircle, XCircle } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { formatDate, formatMoney } from '@/lib/format';
import type { DepositRequest } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Spinner, StatusBadge } from '@/components/ui/Status';
import { must, useAdminAction, useQuery } from '../shared/hooks';
import { fetchProfiles, memberName, type ProfileLite } from '../shared/data';
import { DataList, DetailGrid, FilterChips, Notice, PageHeader, type Column } from '../shared/ui';
import { ConfirmAction } from '../shared/ConfirmAction';

type Decision = 'approve' | 'reject' | 'request_info';

function ProofPreview({ path }: { path: string | null }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const isPdf = !!path && /\.pdf$/i.test(path);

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

  if (!path) return <Notice tone="info">{t('لم يرفق العضو إثباتاً للتحويل.', 'The member did not attach a transfer proof.')}</Notice>;
  if (failed) return <Notice tone="danger">{t('تعذر فتح ملف الإثبات.', 'Could not open the proof file.')}</Notice>;
  if (!url) return <Spinner />;
  return (
    <div className="space-y-2">
      {isPdf ? (
        <div className="flex items-center gap-3 rounded-2xl border hairline bg-white/[0.02] p-4 text-sm text-silver-300">
          <FileText className="h-6 w-6 text-indigo-300" /> {t('ملف PDF', 'PDF document')}
        </div>
      ) : (
        <img src={url} alt={t('إثبات التحويل', 'Transfer proof')} className="max-h-96 w-full rounded-2xl border hairline bg-ink object-contain" />
      )}
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-snow">
        <ExternalLink className="h-3.5 w-3.5" /> {t('فتح في نافذة جديدة (صالح 5 دقائق)', 'Open in new tab (valid 5 minutes)')}
      </a>
    </div>
  );
}

export default function DepositsTab() {
  const { t, lang } = useLang();
  const { run } = useAdminAction();
  const [status, setStatus] = useState('open');
  const [selected, setSelected] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);

  const query = useQuery(async () => {
    let builder = supabase.from('deposit_requests').select('*').order('created_at', { ascending: false }).limit(300);
    if (status === 'open') builder = builder.in('status', ['pending', 'info_requested']);
    else if (status !== 'all') builder = builder.eq('status', status);
    const rows = must(await builder) as DepositRequest[];
    const people = await fetchProfiles(rows.map((row) => row.user_id));
    return { rows, people };
  }, [status]);

  const rows = query.data?.rows ?? [];
  const people: Record<string, ProfileLite> = query.data?.people ?? {};
  const item = useMemo(() => rows.find((row) => row.id === selected) ?? null, [rows, selected]);

  const columns: Column<DepositRequest>[] = [
    { key: 'ref', header: t('المرجع', 'Reference'), cell: (row) => <span dir="ltr" className="font-mono text-xs text-snow">{row.reference}</span> },
    { key: 'member', header: t('العضو', 'Member'), cell: (row) => memberName(people[row.user_id]) },
    { key: 'amount', header: t('المبلغ', 'Amount'), cell: (row) => <span className="font-display text-snow">{formatMoney(row.amount, lang, row.currency)}</span> },
    { key: 'method', header: t('الطريقة', 'Method'), cell: (row) => row.method },
    { key: 'status', header: t('الحالة', 'Status'), cell: (row) => <StatusBadge status={row.status} /> },
    { key: 'date', header: t('التاريخ', 'Date'), cell: (row) => <span className="text-xs text-silver-400">{formatDate(row.created_at, lang, true)}</span> },
  ];

  const meta: Record<Decision, { title: string; label: string; variant: 'success' | 'danger' | 'primary'; note: 'optional' | 'required'; body: string }> = {
    approve: {
      title: t('اعتماد الإيداع', 'Approve deposit'), label: t('اعتماد وإضافة للرصيد', 'Approve & credit'), variant: 'success', note: 'optional',
      body: item ? t(`سيُضاف ${formatMoney(item.amount, 'ar', item.currency)} إلى رصيد العضو فوراً. اعتمد فقط بعد التحقق من وصول التحويل فعلياً.`, `${formatMoney(item.amount, 'en', item.currency)} will be credited to the member immediately. Approve only after verifying the transfer actually arrived.`) : '',
    },
    reject: { title: t('رفض الإيداع', 'Reject deposit'), label: t('رفض', 'Reject'), variant: 'danger', note: 'required', body: t('لن يُضاف أي مبلغ. اذكر السبب للعضو.', 'Nothing will be credited. Tell the member why.') },
    request_info: { title: t('طلب معلومات إضافية', 'Request more information'), label: t('إرسال الطلب', 'Send request'), variant: 'primary', note: 'required', body: t('سيُطلب من العضو تحديث بيانات الإيداع أو الإثبات.', 'The member will be asked to update the deposit details or proof.') },
  };

  const available: Decision[] = item?.status === 'pending' ? ['approve', 'request_info', 'reject'] : item?.status === 'info_requested' ? ['approve', 'reject'] : [];

  const decide = async (note: string) => {
    if (!item || !decision) return false;
    const ok = await run(() => supabase.rpc('admin_review_deposit', { p_id: item.id, p_decision: decision, p_note: note || null }), t('تم تحديث طلب الإيداع.', 'Deposit updated.'));
    if (ok) void query.reload();
    return ok;
  };

  const chips = [
    { value: 'open', label: t('بانتظار المراجعة', 'Awaiting review') },
    { value: 'pending', label: t('قيد الانتظار', 'Pending') },
    { value: 'info_requested', label: t('مطلوب معلومات', 'Info requested') },
    { value: 'approved', label: t('معتمد', 'Approved') },
    { value: 'rejected', label: t('مرفوض', 'Rejected') },
    { value: 'all', label: t('الكل', 'All') },
  ];

  const icons = { approve: <CheckCircle2 className="h-4 w-4" />, reject: <XCircle className="h-4 w-4" />, request_info: <HelpCircle className="h-4 w-4" /> };

  return (
    <>
      <PageHeader eyebrow={t('العمليات المالية', 'Finance')} title={t('الإيداعات', 'Deposits')}
        description={t('لا يُضاف أي مبلغ للرصيد إلا بعد اعتمادك. تحقق من الإثبات ومرجع الدافع قبل القرار.', 'No funds are credited until you approve. Check the proof and payer reference before deciding.')} />
      <div className="mb-5"><FilterChips options={chips} value={status} onChange={setStatus} /></div>

      {query.loading ? <Spinner /> : query.error ? (
        <ErrorState message={t('تعذر تحميل الإيداعات.', 'Could not load deposits.')} onRetry={query.reload} />
      ) : !rows.length ? (
        <EmptyState icon={<ArrowDownToLine className="h-6 w-6" />} title={t('لا توجد إيداعات هنا', 'No deposits here')} />
      ) : (
        <DataList rows={rows} columns={columns} rowKey={(row) => row.id} onRowClick={(row) => setSelected(row.id)} />
      )}

      <Modal open={!!item} onClose={() => setSelected(null)} title={item ? `${t('إيداع', 'Deposit')} ${item.reference}` : ''} wide>
        {item && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge status={item.status} />
              <div className="flex flex-wrap gap-2">
                {available.map((key) => (
                  <Button key={key} size="sm" variant={key === 'approve' ? 'success' : key === 'reject' ? 'danger' : 'secondary'} icon={icons[key]} onClick={() => setDecision(key)}>
                    {meta[key].label}
                  </Button>
                ))}
              </div>
            </div>
            <DetailGrid items={[
              [t('العضو', 'Member'), memberName(people[item.user_id])],
              [t('البريد', 'Email'), <span dir="ltr">{people[item.user_id]?.email}</span>],
              [t('المبلغ', 'Amount'), <span className="font-display">{formatMoney(item.amount, lang, item.currency)}</span>],
              [t('الطريقة', 'Method'), item.method],
              [t('مرجع الدافع', 'Payer reference'), item.payer_reference ? <span dir="ltr" className="font-mono">{item.payer_reference}</span> : null],
              [t('تاريخ الطلب', 'Submitted'), formatDate(item.created_at, lang, true)],
              [t('روجع عبر', 'Reviewed via'), item.reviewed_via],
              [t('تاريخ المراجعة', 'Reviewed at'), formatDate(item.reviewed_at, lang, true)],
              [t('ملاحظة الإدارة', 'Admin note'), item.admin_note],
            ]} />
            <div>
              <h3 className="mb-3 text-sm font-semibold text-snow">{t('إثبات التحويل', 'Transfer proof')}</h3>
              <ProofPreview path={item.proof_path} />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmAction open={!!decision} onClose={() => setDecision(null)} title={decision ? meta[decision].title : ''} body={decision ? meta[decision].body : ''}
        confirmLabel={decision ? meta[decision].label : ''} variant={decision ? meta[decision].variant : 'primary'} note={decision ? meta[decision].note : 'optional'}
        onConfirm={decide} />
    </>
  );
}
