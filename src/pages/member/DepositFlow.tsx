import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Info } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { useSettings } from '@/lib/settings';
import { supabase } from '@/lib/supabase';
import { notifyOwner } from '@/lib/notifyOwner';
import { friendlyError } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import type { DepositRequest } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Status';
import { DetailRow } from '@/pages/member/ui';
import { ProofPicker } from '@/pages/member/ProofPicker';
import { uploadProof } from '@/pages/member/proof';
import { useMemberData } from '@/pages/member/useMemberData';

type Step = 'form' | 'review' | 'done';

export function DepositFlow({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useLang();
  const { session } = useAuth();
  const { settings } = useSettings();
  const { refreshAfterAction } = useMemberData();
  const methods = settings.deposit_methods ?? [];
  const [step, setStep] = useState<Step>('form');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [payerRef, setPayerRef] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<DepositRequest | null>(null);
  const busy = useRef(false);
  const onlyMethod = methods.length === 1 ? methods[0] : '';

  useEffect(() => {
    if (!open) return;
    setStep('form');
    setAmount('');
    setMethod(onlyMethod);
    setPayerRef('');
    setFile(null);
    setErrors({});
    setSubmitError(null);
    setResult(null);
  }, [open, onlyMethod]);

  const value = Number(amount);
  const instructions = t(settings.deposit_instructions?.ar ?? '', settings.deposit_instructions?.en ?? '');

  const validate = () => {
    const next: Record<string, string> = {};
    if (!amount || !Number.isFinite(value) || value < 1) next.amount = t('أدخل مبلغاً لا يقل عن 1 ريال.', 'Enter an amount of at least SAR 1.');
    else if (!/^\d+(\.\d{1,2})?$/.test(amount)) next.amount = t('بحد أقصى منزلتين عشريتين.', 'Up to two decimal places.');
    else if (value > 10000000) next.amount = t('المبلغ أكبر من المسموح.', 'Amount exceeds the allowed limit.');
    if (!method) next.method = t('اختر طريقة الإيداع.', 'Choose a deposit method.');
    if (payerRef.trim().length > 120) next.payerRef = t('الرقم المرجعي طويل جداً.', 'Reference is too long.');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const toReview = (event: FormEvent) => {
    event.preventDefault();
    if (validate()) setStep('review');
  };

  const submit = async () => {
    if (busy.current || !session) return;
    busy.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const proofPath = file ? await uploadProof(session.user.id, file) : null;
      const { data, error } = await supabase.rpc('submit_deposit', {
        p_amount: value,
        p_method: method,
        p_payer_reference: payerRef.trim() || null,
        p_proof_path: proofPath,
      });
      if (error) throw error;
      const row = data as DepositRequest;
      setResult(row);
      setStep('done');
      void notifyOwner('deposit', row.id);
      void refreshAfterAction();
    } catch (cause) {
      const msg = friendlyError(cause);
      setSubmitError(t(msg.ar, msg.en));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };

  const Back = lang === 'ar' ? ArrowRight : ArrowLeft;
  const Next = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <Modal open={open} onClose={submitting ? () => undefined : onClose} title={t('طلب إيداع', 'Deposit request')}>
      {step !== 'done' && (
        <div className="mb-6 flex items-center gap-2" aria-hidden="true">
          {[0, 1].map((i) => (
            <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i === 0 || step === 'review' ? 'bg-gradient-to-l from-burgundy-400 to-indigo-400' : 'bg-white/10'}`} />
          ))}
        </div>
      )}

      {step === 'form' && (
        <form onSubmit={toReview} noValidate className="space-y-5">
          <div>
            <label htmlFor="dep-amount" className="label">{t('المبلغ (ريال سعودي)', 'Amount (SAR)')}</label>
            <div className="relative">
              <input id="dep-amount" inputMode="decimal" dir="ltr" className="field pe-16 text-lg tabular-nums" placeholder="0.00" value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} aria-invalid={!!errors.amount} />
              <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-xs font-semibold text-silver-400">SAR</span>
            </div>
            {errors.amount && <p className="mt-1.5 text-xs text-danger-300">{errors.amount}</p>}
          </div>

          <div>
            <span className="label">{t('طريقة الإيداع', 'Deposit method')}</span>
            {methods.length === 0 ? (
              <p className="rounded-xl border hairline bg-ink/50 p-3 text-sm text-silver-400">{t('لم تُحدَّد طرق الإيداع بعد. تواصل مع الدعم.', 'Deposit methods are not configured yet. Please contact support.')}</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                {methods.map((m) => (
                  <button type="button" role="radio" aria-checked={method === m} key={m} onClick={() => setMethod(m)}
                    className={`rounded-xl border px-4 py-3 text-start text-sm transition ${method === m ? 'border-indigo-400/70 bg-indigo-800/40 text-snow' : 'hairline bg-ink/40 text-silver-300 hover:text-snow'}`}>
                    {m}
                  </button>
                ))}
              </div>
            )}
            {errors.method && <p className="mt-1.5 text-xs text-danger-300">{errors.method}</p>}
          </div>

          {instructions && (
            <div className="flex gap-3 rounded-2xl border border-indigo-400/20 bg-indigo-950/50 p-4 text-sm leading-7 text-silver-200">
              <Info className="mt-1 h-4 w-4 shrink-0 text-indigo-300" />
              <p className="whitespace-pre-line">{instructions}</p>
            </div>
          )}

          <div>
            <label htmlFor="dep-ref" className="label">{t('رقم مرجع التحويل', 'Transfer reference number')}</label>
            <input id="dep-ref" dir="ltr" className="field" maxLength={120} value={payerRef} onChange={(e) => setPayerRef(e.target.value)}
              placeholder={t('كما يظهر في إيصال البنك', 'As shown on your bank receipt')} />
            {errors.payerRef && <p className="mt-1.5 text-xs text-danger-300">{errors.payerRef}</p>}
          </div>

          <ProofPicker file={file} onChange={setFile} />

          <Button type="submit" className="w-full" disabled={methods.length === 0} icon={<Next className="h-4 w-4" />}>
            {t('مراجعة الطلب', 'Review request')}
          </Button>
        </form>
      )}

      {step === 'review' && (
        <div className="space-y-5">
          <div className="rounded-2xl border hairline bg-ink/40 px-4">
            <DetailRow label={t('المبلغ', 'Amount')} value={<span className="font-semibold">{formatMoney(value, lang)}</span>} />
            <DetailRow label={t('الطريقة', 'Method')} value={method} />
            <DetailRow label={t('مرجع التحويل', 'Transfer reference')} value={payerRef.trim() || '—'} mono={!!payerRef.trim()} />
            <DetailRow label={t('الإثبات', 'Proof')} value={file ? file.name : t('بدون', 'None')} />
          </div>
          <p className="flex gap-2 text-xs leading-6 text-silver-400">
            <Clock3 className="mt-1 h-3.5 w-3.5 shrink-0 text-warning-300" />
            {t('لن يُضاف المبلغ إلى رصيدك إلا بعد مراجعة الإدارة والتأكد من التحويل.', 'The amount will only be added to your balance after management reviews and confirms the transfer.')}
          </p>
          {submitError && <p className="rounded-xl border border-danger-500/25 bg-danger-900/30 p-3 text-sm text-danger-300" role="alert">{submitError}</p>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" onClick={() => setStep('form')} disabled={submitting} icon={<Back className="h-4 w-4" />} className="sm:flex-1">{t('تعديل', 'Edit')}</Button>
            <Button onClick={() => void submit()} loading={submitting} className="sm:flex-[2]">{t('تأكيد وإرسال الطلب', 'Confirm and submit')}</Button>
          </div>
        </div>
      )}

      {step === 'done' && result && (
        <div className="text-center">
          <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-success-500/20 animate-pulse-ring" />
            <CheckCircle2 className="relative h-10 w-10 text-success-300" />
          </div>
          <h3 className="text-lg font-semibold text-snow">{t('تم استلام طلب الإيداع', 'Deposit request received')}</h3>
          <div className="mt-5 rounded-2xl border hairline bg-ink/40 px-4 text-start">
            <DetailRow label={t('رقم المرجع', 'Reference')} value={result.reference} mono />
            <DetailRow label={t('المبلغ', 'Amount')} value={formatMoney(Number(result.amount), lang)} />
            <DetailRow label={t('الحالة', 'Status')} value={<StatusBadge status={result.status} />} />
          </div>
          <p className="mt-5 rounded-2xl border border-warning-500/20 bg-warning-900/30 p-4 text-sm leading-7 text-warning-300">
            {t('لن يُضاف المبلغ إلى رصيدك إلا بعد مراجعة الإدارة والتأكد من التحويل', 'The amount will not be added to your balance until management reviews and confirms the transfer')}
          </p>
          <Button className="mt-6 w-full" variant="secondary" onClick={onClose}>{t('تم', 'Done')}</Button>
        </div>
      )}
    </Modal>
  );
}
