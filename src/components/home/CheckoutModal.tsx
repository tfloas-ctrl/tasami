import { useEffect, useState } from 'react';
import { Check, Copy, CreditCard, Wallet, X, XCircle } from 'lucide-react';
import QRCode from 'qrcode';
import { useLang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { notifyOwner } from '@/lib/notifyOwner';
import { formatMoney } from '@/lib/format';
import { useSettings } from '@/lib/settings';
import type { Plan, SubscriptionRequest } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ProofPicker } from '@/pages/member/ProofPicker';
import { uploadProof } from '@/pages/member/proof';

type Method = 'usdt' | 'sawa';

export function CheckoutModal({ plan, userId, onClose }: { plan: Plan | null; userId: string | null; onClose: () => void }) {
  const { t, lang } = useLang();
  const toast = useToast();
  const { settings } = useSettings();
  const [method, setMethod] = useState<Method>('usdt');
  const [reference, setReference] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  const wallet = settings.usdt_wallet_address;
  const network = settings.usdt_network;
  const rateNote = settings.usdt_rate_note;
  const sawaNumber = settings.sawa_payment_number;
  const sawaInstructions = lang === 'ar' ? settings.sawa_payment_instructions.ar : settings.sawa_payment_instructions.en;

  useEffect(() => {
    if (!plan) {
      setMethod('usdt');
      setReference('');
      setFile(null);
      setQr(null);
      return;
    }
    const uri = wallet ? `tron:${wallet}` : '';
    if (!uri) {
      setQr(null);
      return;
    }
    QRCode.toDataURL(uri, { margin: 1, width: 288 })
      .then(setQr)
      .catch(() => setQr(null));
  }, [plan, wallet]);

  if (!plan) return null;

  const copy = (value: string, label: string) => {
    void navigator.clipboard.writeText(value);
    toast(label, 'success');
  };

  const submit = async () => {
    if (submitting) return;
    if (!reference.trim()) {
      toast(t('أدخل مرجع التحويل أولاً.', 'Enter the transfer reference first.'), 'error');
      return;
    }
    setSubmitting(true);
    try {
      let receiptPath: string | null = null;
      if (file && userId) receiptPath = await uploadProof(userId, file);
      const { data, error } = await supabase.rpc('request_subscription', {
        p_plan_id: plan.id,
        p_payment_method: method,
        p_payment_reference: reference.trim(),
        p_receipt_path: receiptPath,
      });
      if (error) throw error;
      const row = data as SubscriptionRequest | null;
      if (row?.id) void notifyOwner('subscription', row.id);
      toast(t('تم إرسال طلب الاشتراك. سيتم التفعيل بعد مراجعة الإدارة.', 'Subscription request sent. It will be activated after admin review.'), 'success');
      onClose();
    } catch (cause) {
      const msg = friendlyError(cause);
      toast(t(msg.ar, msg.en), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const methodCard = (value: Method, title: string, subtitle: string, icon: typeof Wallet) => {
    const Icon = icon;
    const active = method === value;
    return (
      <button type="button" onClick={() => setMethod(value)} aria-pressed={active}
        className={`flex items-center gap-3 rounded-2xl border p-4 text-start transition ${active ? 'border-burgundy-400/50 bg-burgundy-900/40 shadow-glow-burgundy' : 'hairline bg-white/[0.02] hover:border-white/20'}`}>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-burgundy-800/70 text-burgundy-200' : 'bg-white/5 text-silver-400'}`}><Icon className="h-5 w-5" /></span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-snow">{title}</span>
          <span className="block truncate text-xs text-silver-500">{subtitle}</span>
        </span>
        {active && <Check className="ms-auto h-4 w-4 shrink-0 text-burgundy-300" />}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/80 backdrop-blur-sm animate-fade-in sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={t('إتمام الدفع', 'Checkout')}>
      <div className="glass-strong max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] border hairline p-6 animate-fade-in sm:rounded-[28px] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{t('إتمام الدفع', 'Checkout')}</p>
            <h2 className="mt-2 text-xl font-semibold text-snow sm:text-2xl">{lang === 'ar' ? plan.name_ar : plan.name_en}</h2>
            {plan.price !== null && plan.price !== undefined && (
              <p className="mt-1 font-display text-3xl font-light text-metal">{formatMoney(plan.price, lang, plan.currency || 'SAR')}</p>
            )}
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-silver-400 transition hover:bg-white/5 hover:text-snow" aria-label={t('إغلاق', 'Close')}><X className="h-5 w-5" /></button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {methodCard('usdt', t('USDT (عملة رقمية)', 'USDT (crypto)'), t('تحويل شحن فوري', 'Instant crypto transfer'), Wallet)}
          {methodCard('sawa', t('سوا', 'Sawa'), t('تحويل محلي', 'Local transfer'), CreditCard)}
        </div>

        {method === 'usdt' ? (
          <div className="mt-6 space-y-4">
            {qr && wallet ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border hairline bg-white/[0.03] p-5">
                <img src={qr} alt={t('رمز محفظة USDT', 'USDT wallet QR')} className="h-44 w-44 rounded-2xl bg-white p-2" />
                <p className="text-[11px] text-silver-500">{t('امسح الرمز بمحفظتك أو انسخ العنوان يدوياً', 'Scan with your wallet or copy the address manually')}</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-warning-500/25 bg-warning-900/20 p-4 text-xs leading-6 text-warning-200">
                {t('لم يُضبط عنوان محفظة USDT بعد. تواصل مع الإدارة لإتمام التحويل.', 'The USDT wallet address is not configured yet. Contact the administration to complete the transfer.')}
              </div>
            )}
            {wallet && (
              <div className="rounded-2xl border hairline bg-ink/40 p-4">
                <p className="text-xs text-silver-400">{t('عنوان المحفظة', 'Wallet address')}{network ? ` · ${t('الشبكة', 'Network')}: ${network}` : ''}</p>
                <div className="mt-2 flex items-center gap-3">
                  <p dir="ltr" className="min-w-0 flex-1 truncate font-mono text-xs text-snow">{wallet}</p>
                  <button onClick={() => copy(wallet, t('تم نسخ العنوان.', 'Address copied.'))} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border hairline px-3 py-1.5 text-xs font-semibold text-silver-200 transition hover:text-snow">
                    <Copy className="h-3.5 w-3.5" />{t('نسخ', 'Copy')}
                  </button>
                </div>
                {rateNote && <p className="mt-2 text-[11px] leading-5 text-silver-500">{rateNote}</p>}
              </div>
            )}
            <label className="block">
              <span className="label">{t('رقم عملية التحويل (TxID) أو المرجع', 'Transfer hash (TxID) or reference')}</span>
              <input value={reference} onChange={(e) => setReference(e.target.value)} dir="ltr" placeholder="TX1234…"
                className="mt-1.5 w-full rounded-xl border hairline bg-ink/50 px-4 py-3 font-mono text-sm text-snow placeholder:text-silver-600 focus:border-indigo-400/50 focus:outline-none" />
            </label>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {sawaNumber ? (
              <div className="rounded-2xl border hairline bg-ink/40 p-4">
                <p className="text-xs text-silver-400">{t('رقم التحويل (سوا)', 'Sawa transfer number')}</p>
                <div className="mt-2 flex items-center gap-3">
                  <p dir="ltr" className="min-w-0 flex-1 truncate font-mono text-sm text-snow">{sawaNumber}</p>
                  <button onClick={() => copy(sawaNumber, t('تم نسخ الرقم.', 'Number copied.'))} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border hairline px-3 py-1.5 text-xs font-semibold text-silver-200 transition hover:text-snow">
                    <Copy className="h-3.5 w-3.5" />{t('نسخ', 'Copy')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-warning-500/25 bg-warning-900/20 p-4 text-xs leading-6 text-warning-200">
                {t('لم يُضبط رقم سوا بعد. تواصل مع الإدارة لإتمام التحويل.', 'The Sawa number is not configured yet. Contact the administration to complete the transfer.')}
              </div>
            )}
            {sawaInstructions && (
              <div className="rounded-2xl border hairline bg-white/[0.02] p-4 text-sm leading-7 text-silver-300">
                <p className="text-xs text-silver-400">{t('تعليمات التحويل', 'Transfer instructions')}</p>
                <p className="mt-2 whitespace-pre-line">{sawaInstructions}</p>
              </div>
            )}
            <label className="block">
              <span className="label">{t('اسم المُحوِّل أو رقم العملية', 'Sender name or transaction number')}</span>
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder={t('مثال: أحمد محمد — 90321', 'e.g. Ahmed Mohammed — 90321')}
                className="mt-1.5 w-full rounded-xl border hairline bg-ink/50 px-4 py-3 text-sm text-snow placeholder:text-silver-600 focus:border-indigo-400/50 focus:outline-none" />
            </label>
          </div>
        )}

        <div className="mt-5">
          <ProofPicker file={file} onChange={setFile} />
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t hairline pt-5 sm:flex-row-reverse">
          <Button className="w-full sm:w-auto" onClick={() => void submit()} loading={submitting} disabled={!reference.trim()}>
            {t('تأكيد وإرسال الطلب', 'Confirm and submit')}
          </Button>
          <Button variant="secondary" className="w-full sm:w-auto" onClick={onClose} icon={<XCircle className="h-4 w-4" />}>
            {t('إلغاء', 'Cancel')}
          </Button>
        </div>
        <p className="mt-4 text-center text-[11px] leading-5 text-silver-500">
          {t('بعد إرسال الطلب سيراجعها قسم الإدارة ويُفعّل اشتراكك. لن يُخصم أي مبلغ من محفظتك.', 'After submitting, the administration reviews the request and activates your subscription. Nothing is charged to your wallet.')}
        </p>
      </div>
    </div>
  );
}
