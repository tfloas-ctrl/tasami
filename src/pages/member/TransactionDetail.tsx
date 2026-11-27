import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquareWarning } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { notifyOwner } from '@/lib/notifyOwner';
import { friendlyError } from '@/lib/errors';
import { formatDate, formatMoney } from '@/lib/format';
import type { DepositRequest, Plan, SubscriptionRequest, WithdrawalRequest } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Status';
import { useToast } from '@/components/ui/Toast';
import { DetailRow } from '@/pages/member/ui';
import { ProofPicker } from '@/pages/member/ProofPicker';
import { uploadProof } from '@/pages/member/proof';
import { useMemberData } from '@/pages/member/useMemberData';

type Base = { id: string; reference: string; amount: number | null; status: string; date: string };
export type TxItem =
  | (Base & { kind: 'deposit'; deposit: DepositRequest })
  | (Base & { kind: 'withdrawal'; withdrawal: WithdrawalRequest })
  | (Base & { kind: 'subscription'; subscription: SubscriptionRequest; plan?: Plan });

export function TransactionDetail({ item, onClose }: { item: TxItem | null; onClose: () => void }) {
  const { t, lang } = useLang();
  const title = !item ? '' : item.kind === 'deposit' ? t('تفاصيل الإيداع', 'Deposit details') : item.kind === 'withdrawal' ? t('تفاصيل السحب', 'Withdrawal details') : t('تفاصيل طلب الاشتراك', 'Subscription request details');

  return (
    <Modal open={!!item} onClose={onClose} title={title}>
      {item && (
        <div className="space-y-5">
          <div className="rounded-2xl border hairline bg-ink/40 px-4">
            <DetailRow label={t('رقم المرجع', 'Reference')} value={item.reference} mono />
            <DetailRow label={t('الحالة', 'Status')} value={<StatusBadge status={item.status} />} />
            <DetailRow label={t('المبلغ', 'Amount')} value={item.amount !== null ? formatMoney(item.amount, lang) : '—'} />
            {item.kind === 'deposit' && (
              <>
                <DetailRow label={t('الطريقة', 'Method')} value={item.deposit.method} />
                <DetailRow label={t('مرجع التحويل', 'Transfer reference')} value={item.deposit.payer_reference || '—'} mono={!!item.deposit.payer_reference} />
                <DetailRow label={t('الإثبات', 'Proof')} value={item.deposit.proof_path ? t('مرفق', 'Attached') : t('بدون', 'None')} />
              </>
            )}
            {item.kind === 'withdrawal' && (
              <>
                <DetailRow label={t('الرسوم', 'Fee')} value={formatMoney(item.withdrawal.fee, lang)} />
                <DetailRow label={t('إجمالي المخصوم', 'Total deducted')} value={formatMoney(item.withdrawal.amount + item.withdrawal.fee, lang)} />
                <DetailRow label={t('الطريقة', 'Method')} value={item.withdrawal.method} />
                <DetailRow label={t('الوجهة', 'Destination')} value={<span className="break-all">{item.withdrawal.destination}</span>} mono />
                {item.withdrawal.notes && <DetailRow label={t('ملاحظاتك', 'Your notes')} value={item.withdrawal.notes} />}
                {item.withdrawal.completed_at && <DetailRow label={t('تاريخ الإكمال', 'Completed on')} value={formatDate(item.withdrawal.completed_at, lang, true)} />}
              </>
            )}
            {item.kind === 'subscription' && (
              <DetailRow label={t('الباقة', 'Plan')} value={item.plan ? t(item.plan.name_ar, item.plan.name_en) : '—'} />
            )}
            <DetailRow label={t('تاريخ الطلب', 'Requested on')} value={formatDate(item.date, lang, true)} />
          </div>

          {(() => {
            const note = item.kind === 'deposit' ? item.deposit.admin_note : item.kind === 'withdrawal' ? item.withdrawal.admin_note : item.subscription.admin_note;
            return note ? (
              <div className="flex gap-3 rounded-2xl border border-indigo-400/20 bg-indigo-950/50 p-4 text-sm leading-7 text-silver-200">
                <MessageSquareWarning className="mt-1 h-4 w-4 shrink-0 text-indigo-300" />
                <div><p className="text-xs font-semibold text-indigo-200">{t('ملاحظة الإدارة', 'Note from management')}</p><p className="whitespace-pre-line">{note}</p></div>
              </div>
            ) : null;
          })()}

          {item.kind === 'deposit' && item.deposit.status === 'info_requested' && <DepositInfoForm deposit={item.deposit} onDone={onClose} />}
        </div>
      )}
    </Modal>
  );
}

function DepositInfoForm({ deposit, onDone }: { deposit: DepositRequest; onDone: () => void }) {
  const { t } = useLang();
  const { session } = useAuth();
  const toast = useToast();
  const { refreshAfterAction } = useMemberData();
  const [payerRef, setPayerRef] = useState(deposit.payer_reference ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    setPayerRef(deposit.payer_reference ?? '');
    setFile(null);
  }, [deposit.id, deposit.payer_reference]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current || !session) return;
    if (!payerRef.trim() && !file) {
      setError(t('أضف رقم مرجع التحويل أو أرفق إثباتاً جديداً.', 'Add the transfer reference or attach a new proof.'));
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const proofPath = file ? await uploadProof(session.user.id, file) : null;
      const { error: rpcError } = await supabase.rpc('update_deposit_info', { p_id: deposit.id, p_payer_reference: payerRef.trim(), p_proof_path: proofPath });
      if (rpcError) throw rpcError;
      void notifyOwner('deposit', deposit.id);
      toast(t('تم إرسال المعلومات. عاد الطلب إلى المراجعة.', 'Information sent. The request is back under review.'), 'success');
      await refreshAfterAction();
      onDone();
    } catch (cause) {
      const msg = friendlyError(cause);
      setError(t(msg.ar, msg.en));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-warning-500/20 bg-warning-900/15 p-4">
      <p className="text-sm font-semibold text-warning-300">{t('مطلوب منك معلومات إضافية', 'Additional information requested')}</p>
      <div>
        <label htmlFor="info-ref" className="label">{t('رقم مرجع التحويل', 'Transfer reference number')}</label>
        <input id="info-ref" dir="ltr" className="field" maxLength={120} value={payerRef} onChange={(e) => setPayerRef(e.target.value)} />
      </div>
      <ProofPicker file={file} onChange={setFile} />
      {error && <p className="text-xs text-danger-300" role="alert">{error}</p>}
      <Button type="submit" className="w-full" loading={submitting}>{t('إرسال المعلومات', 'Send information')}</Button>
    </form>
  );
}
