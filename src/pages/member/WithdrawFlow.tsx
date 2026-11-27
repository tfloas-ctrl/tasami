import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, ShieldCheck } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { supabase } from '@/lib/supabase';
import { notifyOwner } from '@/lib/notifyOwner';
import { friendlyError } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import type { WithdrawalRequest } from '@/lib/types';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Status';
import { DetailRow } from '@/pages/member/ui';
import { withdrawalMethods } from '@/pages/member/labels';
import { OPEN_WITHDRAWAL, useMemberData } from '@/pages/member/useMemberData';

type Step = 'form' | 'review' | 'done';

export function WithdrawFlow({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang } = useLang();
  const { settings } = useSettings();
  const { derived, withdrawals, refreshAfterAction } = useMemberData();
  const [step, setStep] = useState<Step>('form');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('');
  const [destination, setDestination] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<WithdrawalRequest | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!open) return;
    setStep('form');
    setAmount('');
    setMethod('');
    setDestination('');
    setNotes('');
    setErrors({});
    setSubmitError(null);
    setResult(null);
  }, [open]);

  const min = settings.withdrawal_min !== null && settings.withdrawal_min !== undefined ? Number(settings.withdrawal_min) : null;
  const fee = settings.withdrawal_fee !== null && settings.withdrawal_fee !== undefined ? Number(settings.withdrawal_fee) : 0;
  const processing = t(settings.withdrawal_processing?.ar ?? '', settings.withdrawal_processing?.en ?? '');
  const value = Number(amount);
  const total = (Number.isFinite(value) ? value : 0) + fee;
  const hasOpen = withdrawals.some((w) => OPEN_WITHDRAWAL.includes(w.status));

  const validate = () => {
    const next: Record<string, string> = {};
    if (!amount || !Number.isFinite(value) || value <= 0) next.amount = t('أدخل مبلغاً صحيحاً.', 'Enter a valid amount.');
    else if (!/^\d+(\.\d{1,2})?$/.test(amount)) next.amount = t('بحد أقصى منزلتين عشريتين.', 'Up to two decimal places.');
    else if (min !== null && value < min) next.amount = t(`الحد الأدنى للسحب ${formatMoney(min, lang)}.`, `Minimum withdrawal is ${formatMoney(min, lang)}.`);
    else if (total > derived.available) next.amount = t('المبلغ مع الرسوم يتجاوز رصيدك المتاح.', 'Amount plus fee exceeds your available balance.');
    if (!method) next.method = t('اختر طريقة السحب.', 'Choose a withdrawal method.');
    const dest = destination.trim();
    if (dest.length < 4 || dest.length > 200) next.destination = t('أدخل بيانات الوجهة كاملة (آيبان أو رقم المحفظة).', 'Enter complete destination details (IBAN or wallet).');
    if (notes.length > 500) next.notes = t('الملاحظات طويلة جداً.', 'Notes are too long.');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const toReview = (event: FormEvent) => {
    event.preventDefault();
    if (validate()) setStep('review');
  };

  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { data, error } = await supabase.rpc('submit_withdrawal', {
        p_amount: value,
        p_method: method,
        p_destination: destination.trim(),
        p_notes: notes.trim() || null,
      });
      if (error) throw error;
      const row = data as WithdrawalRequest;
      setResult(row);
      setStep('done');
      void notifyOwner('withdrawal', row.id);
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
    <Modal open={open} onClose={submitting ? () => undefined : onClose} title={t('طلب سحب', 'Withdrawal request')}>
      {step === 'form' && (
        <form onSubmit={toReview} noValidate className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 rounded-2xl border border-indigo-400/20 bg-gradient-to-br from-indigo-900/70 to-burgundy-900/50 p-4">
              <p className="text-xs text-silver-400">{t('الرصيد المتاح للسحب', 'Available to withdraw')}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-snow">{formatMoney(derived.available, lang)}</p>
            </div>
            {min !== null && <MiniInfo label={t('الحد الأدنى', 'Minimum')} value={formatMoney(min, lang)} />}
            {fee > 0 && <MiniInfo label={t('رسوم السحب', 'Withdrawal fee')} value={formatMoney(fee, lang)} />}
            {processing && <div className="col-span-2"><MiniInfo label={t('مدة المعالجة', 'Processing time')} value={processing} /></div>}
          </div>

          {hasOpen && (
            <p className="rounded-xl border border-warning-500/25 bg-warning-900/30 p-3 text-xs leading-6 text-warning-300">
              {t('لديك طلب سحب مفتوح. لا يمكن تقديم طلب جديد حتى تتم معالجته.', 'You have an open withdrawal. A new request cannot be submitted until it is processed.')}
            </p>
          )}

          <div>
            <label htmlFor="wd-amount" className="label">{t('المبلغ (ريال سعودي)', 'Amount (SAR)')}</label>
            <div className="relative">
              <input id="wd-amount" inputMode="decimal" dir="ltr" className="field pe-16 text-lg tabular-nums" placeholder="0.00" value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} aria-invalid={!!errors.amount} />
              <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-xs font-semibold text-silver-400">SAR</span>
            </div>
            {errors.amount && <p className="mt-1.5 text-xs text-danger-300">{errors.amount}</p>}
          </div>

          <div>
            <span className="label">{t('طريقة السحب', 'Withdrawal method')}</span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup">
              {withdrawalMethods.map((m) => (
                <button type="button" role="radio" aria-checked={method === m.en} key={m.en} onClick={() => setMethod(m.en)}
                  className={`rounded-xl border px-2 py-3 text-center text-xs font-semibold transition sm:text-sm ${method === m.en ? 'border-indigo-400/70 bg-indigo-800/40 text-snow' : 'hairline bg-ink/40 text-silver-300 hover:text-snow'}`}>
                  {t(m.ar, m.en)}
                </button>
              ))}
            </div>
            {errors.method && <p className="mt-1.5 text-xs text-danger-300">{errors.method}</p>}
          </div>

          <div>
            <label htmlFor="wd-dest" className="label">{t('بيانات الوجهة', 'Destination details')}</label>
            <textarea id="wd-dest" dir="ltr" rows={2} maxLength={200} className="field resize-none font-mono text-xs" value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder={method === 'USDT TRC20' ? 'T...' : method === 'STC Pay' ? '05XXXXXXXX' : 'SA00 0000 0000 0000 0000 0000'} />
            <p className="mt-1.5 text-[11px] text-silver-500">{t('الآيبان واسم المستفيد، أو رقم STC Pay، أو عنوان محفظة TRC20.', 'IBAN and beneficiary name, STC Pay number, or TRC20 wallet address.')}</p>
            {errors.destination && <p className="mt-1 text-xs text-danger-300">{errors.destination}</p>}
          </div>

          <div>
            <label htmlFor="wd-notes" className="label">{t('ملاحظات (اختياري)', 'Notes (optional)')}</label>
            <input id="wd-notes" className="field" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
            {errors.notes && <p className="mt-1.5 text-xs text-danger-300">{errors.notes}</p>}
          </div>

          <Button type="submit" className="w-full" disabled={hasOpen} icon={<Next className="h-4 w-4" />}>{t('مراجعة الطلب', 'Review request')}</Button>
        </form>
      )}

      {step === 'review' && (
        <div className="space-y-5">
          <div className="rounded-2xl border hairline bg-ink/40 px-4">
            <DetailRow label={t('مبلغ السحب', 'Withdrawal amount')} value={formatMoney(value, lang)} />
            <DetailRow label={t('الرسوم', 'Fee')} value={formatMoney(fee, lang)} />
            <DetailRow label={t('إجمالي المخصوم', 'Total deducted')} value={<span className="font-semibold text-burgundy-200">{formatMoney(total, lang)}</span>} />
            <DetailRow label={t('الطريقة', 'Method')} value={method} />
            <DetailRow label={t('الوجهة', 'Destination')} value={<span className="break-all">{destination.trim()}</span>} mono />
          </div>
          <p className="flex gap-2 text-xs leading-6 text-silver-400">
            <ShieldCheck className="mt-1 h-3.5 w-3.5 shrink-0 text-indigo-300" />
            {t('يُخصم المبلغ من رصيدك فقط عند اكتمال التحويل بعد مراجعة الإدارة. تأكد من صحة بيانات الوجهة.', 'The amount is deducted only when the transfer completes after review. Please double-check the destination.')}
          </p>
          {submitError && <p className="rounded-xl border border-danger-500/25 bg-danger-900/30 p-3 text-sm text-danger-300" role="alert">{submitError}</p>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" onClick={() => setStep('form')} disabled={submitting} icon={<Back className="h-4 w-4" />} className="sm:flex-1">{t('تعديل', 'Edit')}</Button>
            <Button onClick={() => void submit()} loading={submitting} className="sm:flex-[2]">{t('تأكيد طلب السحب', 'Confirm withdrawal')}</Button>
          </div>
        </div>
      )}

      {step === 'done' && result && (
        <div className="text-center">
          <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-success-500/20 animate-pulse-ring" />
            <CheckCircle2 className="relative h-10 w-10 text-success-300" />
          </div>
          <h3 className="text-lg font-semibold text-snow">{t('تم استلام طلب السحب', 'Withdrawal request received')}</h3>
          <div className="mt-5 rounded-2xl border hairline bg-ink/40 px-4 text-start">
            <DetailRow label={t('رقم المرجع', 'Reference')} value={result.reference} mono />
            <DetailRow label={t('المبلغ', 'Amount')} value={formatMoney(Number(result.amount), lang)} />
            <DetailRow label={t('الحالة', 'Status')} value={<StatusBadge status={result.status} />} />
          </div>
          <p className="mt-5 flex justify-center gap-2 text-xs text-silver-400">
            <Clock3 className="h-4 w-4 text-warning-300" />
            {processing || t('سيراجع فريق التسامي طلبك ويبلغك بكل تحديث.', 'The TASAMI team will review your request and notify you of each update.')}
          </p>
          <Button className="mt-6 w-full" variant="secondary" onClick={onClose}>{t('تم', 'Done')}</Button>
        </div>
      )}
    </Modal>
  );
}

function MiniInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border hairline bg-ink/40 p-3">
      <p className="text-[11px] text-silver-500">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-silver-100">{value}</p>
    </div>
  );
}
